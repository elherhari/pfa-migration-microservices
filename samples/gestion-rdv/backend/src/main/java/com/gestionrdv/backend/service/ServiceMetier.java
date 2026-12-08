package com.gestionrdv.backend.service;

import com.gestionrdv.backend.entity.Service;
import com.gestionrdv.backend.repository.ServiceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import java.util.List;

@Component
@RequiredArgsConstructor
public class ServiceMetier {

    private final ServiceRepository serviceRepository;

    public List<Service> getAll() {
        return serviceRepository.findAll();
    }

    public Service getById(Integer id) {
        return serviceRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Service non trouvé"));
    }

    public Service create(Service service) {
        return serviceRepository.save(service);
    }

    public Service update(Integer id, Service updated) {
        Service existing = getById(id);
        existing.setNom(updated.getNom());
        existing.setDescription(updated.getDescription());
        existing.setDuree(updated.getDuree());
        existing.setTarif(updated.getTarif());
        return serviceRepository.save(existing);
    }

    public void delete(Integer id) {
        serviceRepository.deleteById(id);
    }
}