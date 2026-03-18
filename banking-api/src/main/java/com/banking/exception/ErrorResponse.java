package com.banking.exception;

import com.fasterxml.jackson.dataformat.xml.annotation.JacksonXmlRootElement;
import java.time.LocalDateTime;
import java.util.List;

@JacksonXmlRootElement(localName = "ErrorResponse")
public class ErrorResponse {
    private int status;
    private String error;
    private String message;
    private String path;
    private LocalDateTime timestamp;
    private List<String> details;

    // Getters
    public int getStatus() { return status; }
    public String getError() { return error; }
    public String getMessage() { return message; }
    public String getPath() { return path; }
    public LocalDateTime getTimestamp() { return timestamp; }
    public List<String> getDetails() { return details; }

    // Builder
    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private int status;
        private String error;
        private String message;
        private String path;
        private LocalDateTime timestamp;
        private List<String> details;

        public Builder status(int status) { this.status = status; return this; }
        public Builder error(String error) { this.error = error; return this; }
        public Builder message(String message) { this.message = message; return this; }
        public Builder path(String path) { this.path = path; return this; }
        public Builder timestamp(LocalDateTime timestamp) { this.timestamp = timestamp; return this; }
        public Builder details(List<String> details) { this.details = details; return this; }

        public ErrorResponse build() {
            ErrorResponse r = new ErrorResponse();
            r.status = this.status;
            r.error = this.error;
            r.message = this.message;
            r.path = this.path;
            r.timestamp = this.timestamp;
            r.details = this.details;
            return r;
        }
    }
}