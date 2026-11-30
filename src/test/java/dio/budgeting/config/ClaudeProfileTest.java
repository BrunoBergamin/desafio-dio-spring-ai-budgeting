package dio.budgeting.config;

import org.junit.jupiter.api.Test;
import org.springframework.ai.anthropic.AnthropicChatModel;
import org.springframework.ai.anthropic.AnthropicChatOptions;
import org.springframework.ai.audio.transcription.TranscriptionModel;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.openai.OpenAiAudioTranscriptionModel;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Perfil "claude": o chat passa a ser o Claude e a transcricao continua no Whisper. Nao chama a API
 * (a chave e falsa); confere so a montagem, que e onde um erro de configuracao derrubaria a subida.
 */
@SpringBootTest(properties = "ANTHROPIC_API_KEY=chave-falsa-so-para-o-teste")
@ActiveProfiles({"groq", "claude"})
class ClaudeProfileTest {

    @Autowired
    ChatModel chatModel;

    @Autowired
    TranscriptionModel transcriptionModel;

    @Test
    void should_chatWithClaudeAndKeepWhisperForAudio() {
        assertThat(chatModel).isInstanceOf(AnthropicChatModel.class);
        assertThat(transcriptionModel).isInstanceOf(OpenAiAudioTranscriptionModel.class);
    }

    @Test
    void should_notSendSamplingParameters_becauseCurrentClaudeModelsRejectThem() {
        var options = (AnthropicChatOptions) chatModel.getDefaultOptions();

        assertThat(options.getModel()).isEqualTo("claude-opus-5-5");
        assertThat(options.getMaxTokens()).isEqualTo(16000);
        assertThat(options.getTemperature()).isNull();
        assertThat(options.getTopP()).isNull();
        assertThat(options.getTopK()).isNull();
    }
}
