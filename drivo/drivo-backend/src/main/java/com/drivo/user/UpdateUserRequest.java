package com.drivo.user;

import lombok.Data;
import org.hibernate.validator.constraints.URL;

@Data
public class UpdateUserRequest {
    private String name;
    private String phone;
    @URL
    private String profilePhotoUrl;
}
