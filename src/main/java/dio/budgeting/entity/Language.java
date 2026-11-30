package dio.budgeting.entity;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

import java.util.Locale;

/**
 * Idioma da conta. Decide em que lingua a Lumi conversa, qual dica vai para a transcricao do audio e qual
 * moeda a tela mostra: portugues fala em reais e ingles em dolares. Os valores guardados sao so numeros.
 */
public enum Language {

    PT("pt", Locale.forLanguageTag("pt-BR"), "BRL",
            "Áudio em português brasileiro sobre finanças pessoais. As frases geralmente contêm um valor em reais, "
                    + "uma ação (gastei, paguei, comprei) e um local (mercado, farmácia, restaurante, posto, etc.)."),
    EN("en", Locale.US, "USD",
            "English audio about personal finances. Sentences usually contain an amount in dollars, "
                    + "an action (spent, paid, bought) and a place (grocery store, pharmacy, restaurant, gas station, etc.).");

    private final String code;
    private final Locale locale;
    private final String currency;
    private final String transcriptionHint;

    Language(String code, Locale locale, String currency, String transcriptionHint) {
        this.code = code;
        this.locale = locale;
        this.currency = currency;
        this.transcriptionHint = transcriptionHint;
    }

    /** Codigo curto que vai no JSON e na URL: "pt" ou "en". */
    @JsonValue
    public String code() {
        return code;
    }

    public Locale locale() {
        return locale;
    }

    /** Codigo ISO 4217 da moeda que a tela usa para formatar os valores. */
    public String currency() {
        return currency;
    }

    /** Texto de contexto para o Whisper, que acerta mais quando sabe a lingua e o assunto. */
    public String transcriptionHint() {
        return transcriptionHint;
    }

    /**
     * Aceita "en", "EN", "en-US", "pt-BR"... Qualquer coisa vazia ou desconhecida vira portugues,
     * que e o idioma original do projeto.
     */
    @JsonCreator
    public static Language from(String value) {
        if (value == null || value.isBlank()) {
            return PT;
        }
        return value.trim().toLowerCase(Locale.ROOT).startsWith("en") ? EN : PT;
    }
}
