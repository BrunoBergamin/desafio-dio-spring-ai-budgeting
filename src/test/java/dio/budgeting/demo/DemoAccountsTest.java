package dio.budgeting.demo;

import dio.budgeting.entity.Language;
import dio.budgeting.repository.TransactionRepository;
import dio.budgeting.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import static org.assertj.core.api.Assertions.assertThat;

/** Na subida, o modo demo cria as duas contas, cada uma no seu idioma e com os seus gastos. */
@SpringBootTest(properties = "app.demo.enabled=true")
class DemoAccountsTest {

    @Autowired
    UserRepository userRepository;

    @Autowired
    TransactionRepository transactionRepository;

    @Test
    void should_createPortugueseAndEnglishDemoAccounts() {
        var portuguese = userRepository.findByEmail("demo@lumi.local").orElseThrow();
        var english = userRepository.findByEmail("demo-en@lumi.local").orElseThrow();

        assertThat(portuguese.getLanguage()).isEqualTo(Language.PT);
        assertThat(english.getLanguage()).isEqualTo(Language.EN);
        assertThat(transactionRepository.findTop5ByUserIdOrderByDateDescCreatedAtDesc(english.getId()))
                .isNotEmpty()
                .allSatisfy(transaction -> assertThat(transaction.getDescription()).doesNotContain("Mercado", "Padaria"));
    }
}
