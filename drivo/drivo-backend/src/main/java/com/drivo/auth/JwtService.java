package com.drivo.auth;

import io.jsonwebtoken.*;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;
import java.util.function.Function;

@Service
@Slf4j
public class JwtService {

    @Value("${jwt.secret}")
    private String secretKey;

    @Value("${jwt.access-expiry-seconds}")
    private long accessExpirySeconds;

    @Value("${jwt.refresh-expiry-seconds}")
    private long refreshExpirySeconds;

    public String generateAccessToken(UserDetails user) {
        return buildToken(new HashMap<>(), user.getUsername(), accessExpirySeconds * 1000L);
    }

    public String generateRefreshToken(UserDetails user) {
        return buildToken(new HashMap<>(), user.getUsername(), refreshExpirySeconds * 1000L);
    }

    private String buildToken(Map<String, Object> claims, String subject, long expiryMs) {
        return Jwts.builder()
                .claims(claims)
                .subject(subject)
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + expiryMs))
                .signWith(getSignKey())
                .compact();
    }

    public boolean isValid(String token, UserDetails user) {
        try {
            return extractUsername(token).equals(user.getUsername()) && !isExpired(token);
        } catch (JwtException e) {
            log.warn("Invalid JWT: {}", e.getMessage());
            return false;
        }
    }

    public String extractUsername(String token) {
        return extractClaim(token, Claims::getSubject);
    }

    public boolean isExpired(String token) {
        return extractClaim(token, Claims::getExpiration).before(new Date());
    }

    private <T> T extractClaim(String token, Function<Claims, T> resolver) {
        return resolver.apply(Jwts.parser().verifyWith(getSignKey()).build()
                .parseSignedClaims(token).getPayload());
    }

    private SecretKey getSignKey() {
        return Keys.hmacShaKeyFor(resolveSecretBytes(secretKey));
    }

    /**
     * Accepts either Base64-encoded key material (preferred for production) or a plain UTF-8
     * string of at least 32 characters (typical for local dev in application-dev.yml).
     */
    static byte[] resolveSecretBytes(String secret) {
        String s = secret.trim();
        try {
            byte[] decoded = Decoders.BASE64.decode(s);
            if (decoded.length >= 32) {
                return decoded;
            }
        } catch (IllegalArgumentException ignored) {
            /* not valid Base64 — use UTF-8 below */
        }
        byte[] utf8 = s.getBytes(StandardCharsets.UTF_8);
        if (utf8.length < 32) {
            throw new IllegalStateException(
                    "jwt.secret must be at least 32 UTF-8 bytes, or 32+ bytes when Base64-decoded");
        }
        return utf8;
    }
}
