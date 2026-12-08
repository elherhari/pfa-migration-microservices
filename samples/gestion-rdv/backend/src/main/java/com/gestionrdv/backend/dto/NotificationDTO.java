package com.gestionrdv.backend.dto;

import com.gestionrdv.backend.entity.Notification;
import lombok.Data;
import java.time.LocalDateTime;

@Data
public class NotificationDTO {
    private Integer id;
    private String type;
    private LocalDateTime dateEnvoi;
    private String statut;
    private String message;
    private Long clientId;
    private Long employeId;

    public static NotificationDTO fromEntity(Notification n) {
        NotificationDTO dto = new NotificationDTO();
        dto.setId(n.getId());
        dto.setType(n.getType());
        dto.setDateEnvoi(n.getDateEnvoi());
        dto.setStatut(n.getStatut().name());
        dto.setMessage(n.getMessage());
        if (n.getClient() != null)
            dto.setClientId(n.getClient().getId());
        if (n.getEmploye() != null)
            dto.setEmployeId(n.getEmploye().getId());
        return dto;
    }
}