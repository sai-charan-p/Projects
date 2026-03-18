package com.banking.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.transaction.annotation.EnableTransactionManagement;

@Configuration
@EnableTransactionManagement
@EnableJpaRepositories(basePackages = "com.banking.repository")
public class JpaConfig {
    // JPA auto-configured via application.properties
    // @Transactional handled declaratively in service layer
}
