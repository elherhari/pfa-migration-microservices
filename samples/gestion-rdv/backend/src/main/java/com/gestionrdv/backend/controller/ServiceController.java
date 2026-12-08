package com.gestionrdv.backend.controller;

import com.gestionrdv.backend.dto.ServiceDTO;
import com.gestionrdv.backend.entity.Service;
import com.gestionrdv.backend.exception.ResourceNotFoundException;
import com.gestionrdv.backend.repository.ServiceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/services")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class ServiceController {

    private final ServiceRepository serviceRepository;

    @GetMapping
    public List getAll() {
        return serviceRepository.findAll()
                .stream()
                .map(ServiceDTO::fromEntity)
                .collect(Collectors.toList());
    }

    @GetMapping("/{id}")
    public ResponseEntity getById(@PathVariable Integer id) {
        Service service = serviceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Service non trouvé avec l'id : " + id));
        return ResponseEntity.ok(ServiceDTO.fromEntity(service));
    }

    @PostMapping
    public ResponseEntity create(@RequestBody ServiceDTO dto) {
        Service service = new Service();
        service.setNom(dto.getNom());
        service.setDescription(dto.getDescription());
        service.setDuree(dto.getDuree());
        service.setTarif(dto.getTarif());
        return ResponseEntity.ok(ServiceDTO.fromEntity(serviceRepository.save(service)));
    }

    @PutMapping("/{id}")
    public ResponseEntity update(@PathVariable Integer id,
                                 @RequestBody ServiceDTO dto) {
        Service service = serviceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Service non trouvé avec l'id : " + id));
        service.setNom(dto.getNom());
        service.setDescription(dto.getDescription());
        service.setDuree(dto.getDuree());
        service.setTarif(dto.getTarif());
        return ResponseEntity.ok(ServiceDTO.fromEntity(serviceRepository.save(service)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity delete(@PathVariable Integer id) {
        if (!serviceRepository.existsById(id))
            throw new ResourceNotFoundException("Service non trouvé avec l'id : " + id);
        serviceRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}