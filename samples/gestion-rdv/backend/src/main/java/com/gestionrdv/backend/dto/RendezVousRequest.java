package com.gestionrdv.backend.dto;

import lombok.Data;
import java.time.LocalDate;
import java.time.LocalTime;

@Data
public class RendezVousRequest {
    private Long clientId;
    private Long employeId;
    private Integer serviceId;
    private LocalDate localDate;
    private LocalTime heureDebut;
    private LocalTime heureFin;
}