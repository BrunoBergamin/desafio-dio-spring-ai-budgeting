package dio.budgeting.demo;

import dio.budgeting.entity.Budget;
import dio.budgeting.entity.Category;
import dio.budgeting.entity.Language;
import dio.budgeting.entity.RecurringTransaction;
import dio.budgeting.entity.SavingsGoal;
import dio.budgeting.entity.Transaction;
import dio.budgeting.entity.User;
import dio.budgeting.repository.BudgetRepository;
import dio.budgeting.repository.RecurringTransactionRepository;
import dio.budgeting.repository.SavingsGoalRepository;
import dio.budgeting.repository.TransactionRepository;
import dio.budgeting.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;

/**
 * Cria as contas demo (portugues e ingles) com dois meses de gastos ficticios e alguns orcamentos, uma unica vez.
 * Os dados sao inventados de proposito: servem para a Lumi ter o que responder logo de cara.
 */
@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(prefix = "app.demo", name = "enabled", havingValue = "true")
public class DemoDataSeeder implements ApplicationRunner {

    private final DemoProperties properties;
    private final UserRepository userRepository;
    private final TransactionRepository transactionRepository;
    private final BudgetRepository budgetRepository;
    private final RecurringTransactionRepository recurringRepository;
    private final SavingsGoalRepository goalRepository;
    private final PasswordEncoder passwordEncoder;
    private final Clock clock;

    private record Sample(String description, String amount, Category category, int daysAgo) {
    }

    private record Recurring(String description, String amount, Category category, int dayOfMonth) {
    }

    private record Goal(String name, String target, String saved, Integer monthsToDeadline) {
    }

    private record Limit(Category category, String amount) {
    }

    /** Tudo o que uma conta demo recebe, no idioma dela. */
    private record Content(List<Sample> samples, List<Recurring> recurring, List<Goal> goals, List<Limit> budgets) {
    }

    private static final Content PORTUGUESE = new Content(
            List.of(
                    new Sample("Compras da semana no mercado", "312.40", Category.GROCERIES, 1),
                    new Sample("Padaria", "18.50", Category.GROCERIES, 2),
                    new Sample("Almoço no restaurante", "48.90", Category.RESTAURANT, 2),
                    new Sample("Uber para o trabalho", "22.90", Category.TRANSPORT, 3),
                    new Sample("Farmácia: remédio para dor de cabeça", "27.30", Category.PHARMA, 5),
                    new Sample("Gasolina", "180.00", Category.AUTO, 6),
                    new Sample("Pizza de sexta", "72.00", Category.RESTAURANT, 7),
                    new Sample("Conta de luz", "189.75", Category.HOUSING, 8),
                    new Sample("Internet", "119.90", Category.HOUSING, 8),
                    new Sample("Cinema", "64.00", Category.LEISURE, 9),
                    new Sample("Ração do cachorro", "139.90", Category.PETS, 10),
                    new Sample("Mercado", "204.15", Category.GROCERIES, 12),
                    new Sample("Spotify", "21.90", Category.SUBSCRIPTIONS, 13),
                    new Sample("Corte de cabelo", "45.00", Category.PERSONAL_CARE, 14),
                    new Sample("Ônibus", "9.60", Category.TRANSPORT, 15),
                    new Sample("Curso online", "89.00", Category.EDUCATION, 17),
                    new Sample("Presente de aniversário", "120.00", Category.GIFTS, 19),
                    new Sample("Lanche", "24.50", Category.RESTAURANT, 21),
                    new Sample("Tênis novo", "259.90", Category.CLOTHING, 24),
                    // mes anterior, para o painel ter comparacao
                    new Sample("Mercado", "298.70", Category.GROCERIES, 33),
                    new Sample("Conta de luz", "176.20", Category.HOUSING, 36),
                    new Sample("Internet", "119.90", Category.HOUSING, 36),
                    new Sample("Gasolina", "165.00", Category.AUTO, 38),
                    new Sample("Jantar de comemoração", "142.00", Category.RESTAURANT, 40),
                    new Sample("Veterinário", "210.00", Category.PETS, 44),
                    new Sample("Mercado", "254.30", Category.GROCERIES, 47),
                    new Sample("Academia", "99.90", Category.SUBSCRIPTIONS, 50),
                    new Sample("IPVA (parcela)", "230.00", Category.TAXES, 52),
                    // receitas, para o painel ter saldo e nao so gasto
                    new Sample("Projeto freelance", "800.00", Category.FREELANCE, 22),
                    new Sample("Rendimento da poupança", "63.40", Category.INVESTMENTS, 46)),
            List.of(
                    new Recurring("Aluguel", "1500.00", Category.HOUSING, 10),
                    new Recurring("Netflix", "59.90", Category.SUBSCRIPTIONS, 4),
                    new Recurring("Salário", "5200.00", Category.SALARY, 5)),
            List.of(
                    new Goal("Viagem", "6000.00", "1800.00", 4),
                    new Goal("Reserva de emergência", "10000.00", "4200.00", null)),
            List.of(
                    new Limit(Category.GROCERIES, "700.00"),
                    new Limit(Category.RESTAURANT, "300.00"),
                    new Limit(Category.SUBSCRIPTIONS, "100.00"),
                    new Limit(Category.TRANSPORT, "150.00")));

    /** A mesma vida financeira, contada em ingles e em dolares, para quem testa de fora do Brasil. */
    private static final Content ENGLISH = new Content(
            List.of(
                    new Sample("Weekly grocery run", "96.40", Category.GROCERIES, 1),
                    new Sample("Coffee and bagel", "8.75", Category.RESTAURANT, 2),
                    new Sample("Lunch with coworkers", "18.90", Category.RESTAURANT, 2),
                    new Sample("Uber to the office", "14.20", Category.TRANSPORT, 3),
                    new Sample("Pharmacy: allergy pills", "12.49", Category.PHARMA, 5),
                    new Sample("Gas", "48.00", Category.AUTO, 6),
                    new Sample("Friday pizza", "27.50", Category.RESTAURANT, 7),
                    new Sample("Electric bill", "92.30", Category.HOUSING, 8),
                    new Sample("Internet", "65.00", Category.HOUSING, 8),
                    new Sample("Movie tickets", "28.00", Category.LEISURE, 9),
                    new Sample("Dog food", "54.99", Category.PETS, 10),
                    new Sample("Groceries", "74.15", Category.GROCERIES, 12),
                    new Sample("Spotify", "11.99", Category.SUBSCRIPTIONS, 13),
                    new Sample("Haircut", "30.00", Category.PERSONAL_CARE, 14),
                    new Sample("Bus pass", "2.90", Category.TRANSPORT, 15),
                    new Sample("Online course", "29.00", Category.EDUCATION, 17),
                    new Sample("Birthday gift", "45.00", Category.GIFTS, 19),
                    new Sample("Snack", "6.50", Category.RESTAURANT, 21),
                    new Sample("New sneakers", "89.90", Category.CLOTHING, 24),
                    // last month, so the dashboard has something to compare with
                    new Sample("Groceries", "102.70", Category.GROCERIES, 33),
                    new Sample("Electric bill", "88.20", Category.HOUSING, 36),
                    new Sample("Internet", "65.00", Category.HOUSING, 36),
                    new Sample("Gas", "44.00", Category.AUTO, 38),
                    new Sample("Anniversary dinner", "86.00", Category.RESTAURANT, 40),
                    new Sample("Vet visit", "120.00", Category.PETS, 44),
                    new Sample("Groceries", "91.30", Category.GROCERIES, 47),
                    new Sample("Gym membership", "39.99", Category.SUBSCRIPTIONS, 50),
                    new Sample("Car registration (installment)", "75.00", Category.TAXES, 52),
                    // income, so the dashboard shows a balance and not only spending
                    new Sample("Freelance project", "400.00", Category.FREELANCE, 22),
                    new Sample("Savings account interest", "21.40", Category.INVESTMENTS, 46)),
            List.of(
                    new Recurring("Rent", "1400.00", Category.HOUSING, 10),
                    new Recurring("Netflix", "15.49", Category.SUBSCRIPTIONS, 4),
                    new Recurring("Salary", "3800.00", Category.SALARY, 5)),
            List.of(
                    new Goal("Trip to Japan", "3000.00", "900.00", 4),
                    new Goal("Emergency fund", "5000.00", "2100.00", null)),
            List.of(
                    new Limit(Category.GROCERIES, "350.00"),
                    new Limit(Category.RESTAURANT, "150.00"),
                    new Limit(Category.SUBSCRIPTIONS, "60.00"),
                    new Limit(Category.TRANSPORT, "80.00")));

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        seed(Language.PT, PORTUGUESE);
        seed(Language.EN, ENGLISH);
    }

    /**
     * Semeia por bloco, e nao "pula se a conta existe": com o MySQL guardando os dados em volume, uma versao
     * nova do projeto precisa conseguir acrescentar o que ainda nao existe (receitas, por exemplo) numa
     * conta demo criada por uma versao anterior.
     */
    private void seed(Language language, Content content) {
        var email = properties.emailFor(language);
        var user = userRepository.findByEmail(email).orElseGet(() -> {
            var created = userRepository.save(new User(properties.nameFor(language), email,
                    passwordEncoder.encode(properties.password()), language));
            log.info("[demo] conta demo criada: {} (senha no .env.example)", email);
            return created;
        });
        var today = LocalDate.now(clock);

        if (transactionRepository.findTop5ByUserIdOrderByDateDescCreatedAtDesc(user.getId()).isEmpty()) {
            for (var sample : content.samples()) {
                transactionRepository.save(new Transaction(user, sample.description(),
                        new BigDecimal(sample.amount()), sample.category(), today.minusDays(sample.daysAgo())));
            }
            log.info("[demo] {}: {} lançamentos de exemplo criados", email, content.samples().size());
        }

        // Contas fixas: alem de aparecerem na pagina "Recorrentes", elas geram os lancamentos
        // de Netflix e salario sozinhas na subida, mostrando o recurso funcionando de verdade.
        if (recurringRepository.countByUserId(user.getId()) == 0) {
            var twoMonthsAgo = today.minusMonths(2).withDayOfMonth(1);
            for (var recurring : content.recurring()) {
                recurringRepository.save(new RecurringTransaction(user, recurring.description(),
                        new BigDecimal(recurring.amount()), recurring.category(), recurring.dayOfMonth(),
                        twoMonthsAgo, null));
            }
            log.info("[demo] {}: {} contas recorrentes de exemplo criadas", email, content.recurring().size());
        }

        if (goalRepository.countByUserId(user.getId()) == 0) {
            for (var goal : content.goals()) {
                var deadline = goal.monthsToDeadline() == null ? null : today.plusMonths(goal.monthsToDeadline());
                var created = new SavingsGoal(user, goal.name(), new BigDecimal(goal.target()), deadline);
                created.changeSaved(new BigDecimal(goal.saved()));
                goalRepository.save(created);
            }
            log.info("[demo] {}: {} metas de economia de exemplo criadas", email, content.goals().size());
        }

        var month = today.withDayOfMonth(1);
        if (budgetRepository.findAllByUserIdAndReferenceMonthOrderByCategory(user.getId(), month).isEmpty()) {
            for (var limit : content.budgets()) {
                budgetRepository.save(new Budget(user, limit.category(), month, new BigDecimal(limit.amount())));
            }
            log.info("[demo] {}: {} orçamentos de exemplo criados para {}", email, content.budgets().size(), month);
        }
    }
}
