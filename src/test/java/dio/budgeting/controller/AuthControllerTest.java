package dio.budgeting.controller;

import dio.budgeting.dto.response.AuthResponse;
import dio.budgeting.dto.response.UserResponse;
import dio.budgeting.entity.Language;
import dio.budgeting.exception.BusinessException;
import dio.budgeting.exception.InvalidCredentialsException;
import dio.budgeting.security.AppUserDetailsService;
import dio.budgeting.service.AuthService;
import dio.budgeting.support.SecuredWebMvcTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SecuredWebMvcTest(AuthController.class)
class AuthControllerTest {

    static final String USER_ID = "33333333-3333-3333-3333-333333333333";

    @Autowired
    MockMvc mockMvc;

    @MockitoBean
    AuthService authService;

    @MockitoBean
    AppUserDetailsService userDetailsService;

    @Test
    void should_return201WithToken_when_registrationIsValid() throws Exception {
        when(authService.register(any())).thenReturn(AuthResponse.bearer("token-jwt", 28800,
                new UserResponse(UUID.fromString(USER_ID), "Bruno", "bruno@email.com", null)));

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name": "Bruno", "email": "bruno@email.com", "password": "senha-forte-123"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").value("token-jwt"))
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.user.name").value("Bruno"));
    }

    @Test
    void should_return400_when_passwordIsTooShort() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name": "Bruno", "email": "bruno@email.com", "password": "123"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.password").exists());

        verifyNoInteractions(authService);
    }

    @Test
    void should_return422_when_emailAlreadyExists() throws Exception {
        when(authService.register(any())).thenThrow(new BusinessException("já existe uma conta com esse e-mail"));

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name": "Bruno", "email": "bruno@email.com", "password": "senha-forte-123"}
                                """))
                .andExpect(status().isUnprocessableContent());
    }

    @Test
    void should_return401_when_credentialsAreInvalid() throws Exception {
        when(authService.login(any())).thenThrow(new InvalidCredentialsException());

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "bruno@email.com", "password": "errada"}
                                """))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.title").value("Credenciais inválidas"));
    }

    @Test
    void should_return401_when_meIsCalledWithoutToken() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(username = USER_ID)
    void should_returnCurrentUser_when_authenticated() throws Exception {
        when(authService.me(UUID.fromString(USER_ID)))
                .thenReturn(new UserResponse(UUID.fromString(USER_ID), "Bruno", "bruno@email.com", null));

        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("bruno@email.com"));
    }

    @Test
    void should_alsoSendTheTokenInAnHttpOnlyCookie_when_loggingIn() throws Exception {
        when(authService.login(any())).thenReturn(AuthResponse.bearer("token-jwt", 28800,
                new UserResponse(UUID.fromString(USER_ID), "Bruno", "bruno@email.com", null)));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "bruno@email.com", "password": "senha-forte-123"}
                                """))
                .andExpect(status().isOk())
                // O corpo continua trazendo o token, para Swagger e curl
                .andExpect(jsonPath("$.token").value("token-jwt"))
                // e o site recebe o mesmo token num cookie que o JavaScript nao le
                .andExpect(header().string("Set-Cookie",
                        org.hamcrest.Matchers.allOf(
                                org.hamcrest.Matchers.containsString("lumi_token=token-jwt"),
                                org.hamcrest.Matchers.containsString("HttpOnly"),
                                org.hamcrest.Matchers.containsString("SameSite=Strict"),
                                org.hamcrest.Matchers.containsString("Path=/api"),
                                org.hamcrest.Matchers.containsString("Max-Age=28800"))));
    }

    @Test
    void should_sendTheCookie_when_enteringTheDemoAccount() throws Exception {
        when(authService.demoLogin(Language.PT)).thenReturn(AuthResponse.bearer("token-demo", 28800,
                new UserResponse(UUID.fromString(USER_ID), "Bruno (demo)", "demo@lumi.local", null)));

        mockMvc.perform(post("/api/auth/demo"))
                .andExpect(status().isOk())
                .andExpect(header().string("Set-Cookie", org.hamcrest.Matchers.containsString("lumi_token=token-demo")));
    }

    @Test
    void should_enterTheEnglishDemoAccount_when_langIsEn() throws Exception {
        when(authService.demoLogin(Language.EN)).thenReturn(AuthResponse.bearer("token-en", 28800,
                new UserResponse(UUID.fromString(USER_ID), "Alex (demo)", "demo-en@lumi.local", null,
                        Language.EN)));

        mockMvc.perform(post("/api/auth/demo").param("lang", "en"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.language").value("en"));
    }

    @Test
    @WithMockUser(username = USER_ID)
    void should_changeTheLanguage_when_authenticated() throws Exception {
        when(authService.changeLanguage(UUID.fromString(USER_ID), Language.EN))
                .thenReturn(new UserResponse(UUID.fromString(USER_ID), "Bruno", "bruno@email.com", null,
                        Language.EN));

        mockMvc.perform(put("/api/auth/me/language")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"language": "en"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.language").value("en"));
    }

    @Test
    @WithMockUser(username = USER_ID)
    void should_rejectMissingLanguage() throws Exception {
        mockMvc.perform(put("/api/auth/me/language")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void should_clearTheCookie_when_loggingOut() throws Exception {
        mockMvc.perform(post("/api/auth/logout"))
                .andExpect(status().isNoContent())
                .andExpect(header().string("Set-Cookie", org.hamcrest.Matchers.containsString("Max-Age=0")));

        verifyNoInteractions(authService);
    }
}
