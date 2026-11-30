package dio.budgeting.service;

import dio.budgeting.entity.Language;
import dio.budgeting.tool.ToolUser;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.memory.ChatMemory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.EnumMap;
import java.util.Map;
import java.util.UUID;

/**
 * Toda a conversa com o Spring AI passa por aqui: system prompt com a data de hoje,
 * usuario no {@code ToolContext} (para as ferramentas) e chave da memoria de conversa.
 */
@Slf4j
@Component
public class LumiChat {

    private final ChatClient chatClient;
    private final ChatMemory chatMemory;
    private final Map<Language, Resource> systemPrompts;
    private final Clock clock;

    public LumiChat(ChatClient chatClient,
                    ChatMemory chatMemory,
                    @Value("classpath:prompts/system-message.st") Resource portuguesePrompt,
                    @Value("classpath:prompts/system-message-en.st") Resource englishPrompt,
                    Clock clock) {
        this.chatClient = chatClient;
        this.chatMemory = chatMemory;
        this.systemPrompts = new EnumMap<>(Map.of(Language.PT, portuguesePrompt, Language.EN, englishPrompt));
        this.clock = clock;
    }

    /** Conversa em portugues, o idioma original do projeto. */
    public String answer(UUID userId, String conversationKey, String message) {
        return answer(userId, Language.PT, conversationKey, message);
    }

    /**
     * O idioma escolhe o system prompt (que diz em que lingua responder e em que moeda falar) e o formato
     * da data de hoje ("2026-11-29 (domingo)" ou "2026-11-29 (Sunday)").
     */
    public String answer(UUID userId, Language language, String conversationKey, String message) {
        var lang = language == null ? Language.PT : language;
        var today = LocalDate.now(clock).format(DateTimeFormatter.ofPattern("yyyy-MM-dd (EEEE)", lang.locale()));
        var answer = dropRepeatedOpening(chatClient.prompt()
                .system(system -> system.text(systemPrompts.get(lang)).param("today", today))
                .toolContext(Map.of(ToolUser.USER_ID, userId))
                .advisors(advisors -> advisors.param(ChatMemory.CONVERSATION_ID, conversationKey))
                .user(message)
                .call()
                .content());
        // O conteudo da conversa e dado financeiro pessoal: em INFO fica so o tamanho, o texto vai para DEBUG
        log.info("[lumi] user={} idioma={} conversa={} pergunta={} chars | resposta={} chars",
                userId, lang.code(), conversationKey, message.length(), answer == null ? 0 : answer.length());
        log.debug("[lumi] pergunta='{}' | resposta='{}'", message, answer);
        return answer;
    }

    /**
     * Alguns modelos (o gpt-oss da Groq, por exemplo) mandam uma frase "de passagem" junto com a chamada da
     * ferramenta e depois a resposta final; o {@code ToolCallingAdvisor} junta os dois textos e a pessoa recebe
     * "Neste mês você gastou X.Neste mês você gastou X. ...". Se a primeira frase aparece de novo mais adiante,
     * fica so a partir da segunda ocorrencia, que e a resposta completa.
     */
    static String dropRepeatedOpening(String answer) {
        if (answer == null || answer.isBlank()) {
            return answer;
        }
        var firstStop = answer.indexOf(". ");
        var opening = firstStop > 0 ? answer.substring(0, firstStop + 1) : null;
        if (opening == null) {
            return answer;
        }
        var again = answer.indexOf(opening, opening.length());
        return again > 0 ? answer.substring(again).strip() : answer;
    }

    public void forget(String conversationKey) {
        chatMemory.clear(conversationKey);
        log.info("[lumi] conversa apagada: {}", conversationKey);
    }
}
