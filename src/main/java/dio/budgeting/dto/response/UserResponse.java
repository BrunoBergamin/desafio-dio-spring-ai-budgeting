package dio.budgeting.dto.response;

import dio.budgeting.entity.Language;

import java.util.UUID;

public record UserResponse(UUID id, String name, String email, String phone, Language language) {

    /** Conta sem idioma informado e em portugues, o idioma original do projeto. */
    public UserResponse(UUID id, String name, String email, String phone) {
        this(id, name, email, phone, Language.PT);
    }
}
