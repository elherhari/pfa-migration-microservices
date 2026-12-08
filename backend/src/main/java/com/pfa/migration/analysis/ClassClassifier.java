
package com.pfa.migration.analysis;

import com.github.javaparser.ast.body.ClassOrInterfaceDeclaration;
import com.github.javaparser.ast.body.TypeDeclaration;
import java.util.List;

/** Déduit le rôle d'une classe : annotations d'abord, puis nom et package. */
final class ClassClassifier {

    private ClassClassifier() {
    }

    static ClassType classify(TypeDeclaration<?> td, String packageName, List<String> annotations) {
        for (String a : annotations) {
            switch (a) {
                case "RestController", "Controller" -> { return ClassType.CONTROLLER; }
                case "Service" -> { return ClassType.SERVICE; }
                case "Repository" -> { return ClassType.REPOSITORY; }
                case "Entity", "MappedSuperclass" -> { return ClassType.ENTITY; }
                case "Configuration" -> { return ClassType.CONFIGURATION; }
                case "ControllerAdvice", "RestControllerAdvice" -> { return ClassType.EXCEPTION; }
                default -> { }
            }
        }

        String name = td.getNameAsString();
        String pkg = packageName.toLowerCase();

        if (td instanceof ClassOrInterfaceDeclaration cid) {
            boolean extendsRepository = cid.getExtendedTypes().stream()
                    .anyMatch(t -> t.getNameAsString().endsWith("Repository"));
            if (extendsRepository) {
                return ClassType.REPOSITORY;
            }

            boolean extendsException = cid.getExtendedTypes().stream()
                    .anyMatch(t -> t.getNameAsString().endsWith("Exception"));
            if (extendsException) {
                return ClassType.EXCEPTION;
            }
        }

        if (name.endsWith("DTO") || name.endsWith("Request") || name.endsWith("Response")
                || pkg.contains("dto")) {
            return ClassType.DTO;
        }

        if (name.endsWith("Exception") || pkg.contains("exception")) {
            return ClassType.EXCEPTION;
        }

        if (pkg.contains("security")) {
            return ClassType.SECURITY;
        }

        if (pkg.contains("entity") || pkg.contains("model") || pkg.contains("domain")) {
            return ClassType.ENTITY;
        }

        if (pkg.contains("controller")) {
            return ClassType.CONTROLLER;
        }

        // Priorité au package service avant l'annotation générique @Component.
        if (pkg.contains("service")) {
            return ClassType.SERVICE;
        }

        if (pkg.contains("repository")) {
            return ClassType.REPOSITORY;
        }

        if (annotations.contains("Component")) {
            return ClassType.COMPONENT;
        }

        return ClassType.OTHER;
    }
}
