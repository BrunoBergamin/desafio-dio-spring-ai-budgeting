package dio.budgeting.service;

import dio.budgeting.entity.Language;
import dio.budgeting.entity.User;
import dio.budgeting.exception.BusinessException;
import dio.budgeting.exception.FeatureUnavailableException;
import dio.budgeting.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.ai.audio.transcription.TranscriptionModel;
import org.springframework.ai.audio.tts.TextToSpeechModel;
import org.springframework.ai.openai.OpenAiAudioTranscriptionOptions;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mock.web.MockMultipartFile;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AssistantServiceTest {

    static final UUID USER = UUID.randomUUID();

    @Mock
    LumiChat lumiChat;

    @Mock
    TranscriptionModel transcriptionModel;

    @Mock
    ObjectProvider<TextToSpeechModel> textToSpeechProvider;

    @Mock
    UserRepository userRepository;

    AssistantService service;

    @BeforeEach
    void setUp() {
        service = new AssistantService(lumiChat, transcriptionModel, textToSpeechProvider, userRepository);
    }

    @Test
    void should_scopeConversationToTheUser_when_chatting() {
        when(lumiChat.answer(USER, Language.PT, USER + ":principal", "oi")).thenReturn("Oi!");

        var response = service.chat(USER, "principal", "oi");

        assertThat(response.answer()).isEqualTo("Oi!");
        assertThat(response.conversationId()).isEqualTo("principal");
    }

    @Test
    void should_useDefaultConversation_when_idIsMissing() {
        when(lumiChat.answer(USER, Language.PT, USER + ":default", "oi")).thenReturn("Oi!");

        assertThat(service.chat(USER, null, "oi").conversationId()).isEqualTo("default");
    }

    @Test
    void should_isolateConversations_when_usersAreDifferent() {
        var other = UUID.randomUUID();
        when(lumiChat.answer(any(), any(), any(), any())).thenReturn("ok");

        service.chat(USER, "x", "oi");
        service.chat(other, "x", "oi");

        verify(lumiChat).answer(USER, Language.PT, USER + ":x", "oi");
        verify(lumiChat).answer(other, Language.PT, other + ":x", "oi");
    }

    @Test
    void should_rejectEmptyFile() {
        var empty = new MockMultipartFile("file", "vazio.m4a", "audio/m4a", new byte[0]);

        assertThatThrownBy(() -> service.voiceToText(USER, null, empty))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("arquivo de áudio");
    }

    @Test
    void should_rejectFileThatIsNotAudio() {
        var pdf = new MockMultipartFile("file", "extrato.pdf", "application/pdf", "conteudo".getBytes());

        assertThatThrownBy(() -> service.voiceToText(USER, null, pdf))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("não é um áudio");
    }

    @Test
    void should_explainFormat_when_providerRejectsTheAudio() {
        when(transcriptionModel.transcribe(any()))
                .thenThrow(new RuntimeException("400: file must be one of the following types: [flac mp3 m4a wav]"));

        assertThatThrownBy(() -> service.voiceToText(USER, null, audio()))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("converta para mp3 ou wav");
    }

    @Test
    void should_rethrow_when_errorIsNotAboutTheFormat() {
        when(transcriptionModel.transcribe(any())).thenThrow(new IllegalStateException("401: invalid api key"));

        assertThatThrownBy(() -> service.voiceToText(USER, null, audio())).isInstanceOf(IllegalStateException.class);
    }

    @Test
    void should_failFast_when_speechIsDisabled() {
        when(textToSpeechProvider.getIfAvailable()).thenReturn(null);

        assertThatThrownBy(() -> service.voiceToVoice(USER, null, audio()))
                .isInstanceOf(FeatureUnavailableException.class)
                .hasMessageContaining("/assistant/voice/text");
    }

    @Test
    void should_rejectBlankTranscription() {
        when(transcriptionModel.transcribe(any())).thenReturn("   ");

        assertThatThrownBy(() -> service.voiceToText(USER, null, audio()))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("não foi possível entender o áudio");
    }

    @Test
    void should_sendTranscriptionToLumi_when_audioIsValid() {
        when(transcriptionModel.transcribe(any())).thenReturn(" Gastei 80 reais no mercado. ");
        when(lumiChat.answer(USER, Language.PT, USER + ":default", "Gastei 80 reais no mercado.")).thenReturn("Registrei.");

        var response = service.voiceToText(USER, null, audio());

        assertThat(response.transcription()).isEqualTo("Gastei 80 reais no mercado.");
        assertThat(response.answer()).isEqualTo("Registrei.");
    }

    @Test
    void should_answerInEnglish_when_accountLanguageIsEnglish() {
        when(userRepository.findById(USER)).thenReturn(Optional.of(new User("Alex", "alex@email.com", "hash", Language.EN)));
        when(lumiChat.answer(USER, Language.EN, USER + ":default", "I spent 20 dollars on lunch")).thenReturn("Saved.");

        assertThat(service.chat(USER, null, "I spent 20 dollars on lunch").answer()).isEqualTo("Saved.");
    }

    @Test
    void should_keepTheDefaultModel_when_transcriptionLanguageChanges() {
        var defaults = OpenAiAudioTranscriptionOptions.builder()
                .model("whisper-large-v3-turbo")
                .language("pt")
                .prompt("dica em portugues")
                .temperature(0f)
                .build();

        var english = AssistantService.optionsFor(defaults, Language.EN);

        assertThat(english.getModel()).isEqualTo("whisper-large-v3-turbo");
        assertThat(english.getLanguage()).isEqualTo("en");
        assertThat(english.getPrompt()).contains("English audio");
        assertThat(english.getTemperature()).isZero();
    }

    private MockMultipartFile audio() {
        return new MockMultipartFile("file", "gravacao.m4a", "audio/m4a", "bytes-de-audio".getBytes());
    }
}
