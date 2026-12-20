package com.pfa.migration.analysis;

import com.github.javaparser.JavaParser;
import com.github.javaparser.ParseResult;
import com.github.javaparser.ParserConfiguration;
import com.github.javaparser.ast.CompilationUnit;
import com.github.javaparser.ast.ImportDeclaration;
import com.github.javaparser.ast.Node;
import com.github.javaparser.ast.body.ClassOrInterfaceDeclaration;
import com.github.javaparser.ast.body.FieldDeclaration;
import com.github.javaparser.ast.body.MethodDeclaration;
import com.github.javaparser.ast.body.Parameter;
import com.github.javaparser.ast.body.TypeDeclaration;
import com.github.javaparser.ast.body.VariableDeclarator;
import com.github.javaparser.ast.expr.AnnotationExpr;
import com.github.javaparser.ast.expr.NameExpr;
import com.github.javaparser.ast.expr.ObjectCreationExpr;
import com.github.javaparser.ast.type.ClassOrInterfaceType;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class CodeAnalysisService {

    private final Path workspaceRoot;

    public CodeAnalysisService(@Value("${app.workspace-dir:workspaces}") String workspaceDir) {
        this.workspaceRoot = Path.of(workspaceDir).toAbsolutePath().normalize();
    }

    /** Un type Java parsé avec le contexte de son fichier. */
    private record ParsedType(CompilationUnit cu, TypeDeclaration<?> td, ClassInfo info) {
    }

    public AnalysisResult analyze(String projectId) {
        String id;
        try {
            id = UUID.fromString(projectId).toString();
        } catch (IllegalArgumentException e) {
            throw new ProjectNotFoundException(projectId);
        }
        Path sourceDir = workspaceRoot.resolve(id).resolve("source");
        if (!Files.isDirectory(sourceDir)) {
            throw new ProjectNotFoundException(projectId);
        }

        List<String> errors = new ArrayList<>();
        List<ParsedType> types = parseAll(sourceDir, errors);

        // Index : nom simple -> liste de noms qualifiés
        Map<String, List<String>> index = new HashMap<>();
        for (ParsedType pt : types) {
            index.computeIfAbsent(pt.info().simpleName(), k -> new ArrayList<>()).add(pt.info().fqn());
        }
        Map<String, ClassInfo> byFqn = types.stream()
                .collect(Collectors.toMap(pt -> pt.info().fqn(), ParsedType::info, (a, b) -> a));

        Map<String, Map<String, Integer>> depKinds = new TreeMap<>();
        for (ParsedType pt : types) {
            collectDependencies(pt, index, byFqn, depKinds);
        }

        List<DependencyInfo> dependencies = depKinds.entrySet().stream()
                .map(e -> {
                    String[] parts = e.getKey().split("->");
                    int weight = e.getValue().values().stream().mapToInt(Integer::intValue).sum();
                    return new DependencyInfo(parts[0], parts[1], weight, new TreeMap<>(e.getValue()));
                })
                .sorted(Comparator.comparingInt(DependencyInfo::weight).reversed()
                        .thenComparing(DependencyInfo::from).thenComparing(DependencyInfo::to))
                .toList();

        List<ClassInfo> classes = types.stream()
                .map(ParsedType::info)
                .sorted(Comparator.comparing(ClassInfo::fqn))
                .toList();

        Map<ClassType, Long> countByType = new EnumMap<>(ClassType.class);
        for (ClassInfo c : classes) {
            countByType.merge(c.type(), 1L, Long::sum);
        }

        return new AnalysisResult(id, classes.size(), dependencies.size(), countByType,
                classes, dependencies, errors);
    }

    private List<ParsedType> parseAll(Path sourceDir, List<String> errors) {
        // Une instance indépendante pour chaque analyse.
        JavaParser parser = new JavaParser(
                new ParserConfiguration()
                        .setLanguageLevel(ParserConfiguration.LanguageLevel.JAVA_17));

        List<Path> files;
        try (Stream<Path> walk = Files.walk(sourceDir)) {
            files = walk.filter(Files::isRegularFile)
                    .filter(p -> p.toString().endsWith(".java"))
                    .filter(p -> isMainSource(sourceDir.relativize(p).toString().replace('\\', '/')))
                    .sorted()
                    .toList();
        } catch (IOException e) {
            throw new java.io.UncheckedIOException(e);
        }

        List<ParsedType> result = new ArrayList<>();
        for (Path file : files) {
            String rel = sourceDir.relativize(file).toString().replace('\\', '/');
            try {
                ParseResult<CompilationUnit> pr = parser.parse(file);
                if (!pr.isSuccessful() || pr.getResult().isEmpty()) {
                    errors.add(rel + " : " + pr.getProblems().stream()
                            .map(p -> p.getMessage()).findFirst().orElse("erreur de parsing"));
                    continue;
                }
                CompilationUnit cu = pr.getResult().get();
                String pkg = cu.getPackageDeclaration().map(p -> p.getNameAsString()).orElse("");
                for (TypeDeclaration<?> td : cu.getTypes()) {
                    result.add(new ParsedType(cu, td, buildInfo(td, pkg, rel)));
                }
            } catch (IOException e) {
                errors.add(rel + " : lecture impossible (" + e.getMessage() + ")");
            }
        }
        return result;
    }

    private boolean isMainSource(String rel) {
        return !(rel.contains("/src/test/") || rel.startsWith("src/test/")
                || rel.contains("/target/") || rel.startsWith("target/")
                || rel.contains("node_modules/") || rel.contains(".git/"));
    }

    private ClassInfo buildInfo(TypeDeclaration<?> td, String pkg, String rel) {
        List<String> annotations = td.getAnnotations().stream()
                .map(AnnotationExpr::getNameAsString).toList();
        String name = td.getNameAsString();
        String fqn = pkg.isEmpty() ? name : pkg + "." + name;
        int lines = td.getRange().map(r -> r.end.line - r.begin.line + 1).orElse(0);
        return new ClassInfo(fqn, name, pkg, rel,
                ClassClassifier.classify(td, pkg, annotations),
                kindOf(td), annotations, td.getMethods().size(), lines);
    }

    private String kindOf(TypeDeclaration<?> td) {
        if (td.isEnumDeclaration()) {
            return "enum";
        }
        if (td.isRecordDeclaration()) {
            return "record";
        }
        if (td.isAnnotationDeclaration()) {
            return "annotation";
        }
        return td instanceof ClassOrInterfaceDeclaration c && c.isInterface() ? "interface" : "class";
    }

    private void collectDependencies(ParsedType pt, Map<String, List<String>> index,
                                     Map<String, ClassInfo> byFqn,
                                     Map<String, Map<String, Integer>> depKinds) {
        String pkg = pt.info().packageName();
        Map<String, String> explicitImports = new HashMap<>();
        Set<String> wildcardPackages = new HashSet<>();
        for (ImportDeclaration imp : pt.cu().getImports()) {
            if (imp.isStatic()) {
                continue;
            }
            String name = imp.getNameAsString();
            if (imp.isAsterisk()) {
                wildcardPackages.add(name);
            } else {
                explicitImports.put(name.substring(name.lastIndexOf('.') + 1), name);
            }
        }

        // Références de types : champs, paramètres, retours, héritage, new, génériques...
        for (ClassOrInterfaceType t : pt.td().findAll(ClassOrInterfaceType.class)) {
            addIfProjectClass(pt, t.getNameAsString(), kindOf(t), pkg, explicitImports,
                    wildcardPackages, index, byFqn, depKinds);
        }
        // Appels statiques ou constantes : Foo.bar(), Foo.CONSTANTE
        for (NameExpr n : pt.td().findAll(NameExpr.class)) {
            String name = n.getNameAsString();
            if (!name.isEmpty() && Character.isUpperCase(name.charAt(0))) {
                addIfProjectClass(pt, name, "STATIC_REFERENCE", pkg, explicitImports,
                        wildcardPackages, index, byFqn, depKinds);
            }
        }
    }

    private void addIfProjectClass(ParsedType pt, String simpleName, String kind, String pkg,
                                   Map<String, String> explicitImports, Set<String> wildcardPackages,
                                   Map<String, List<String>> index, Map<String, ClassInfo> byFqn,
                                   Map<String, Map<String, Integer>> depKinds) {
        String target = resolve(simpleName, pkg, explicitImports, wildcardPackages, index, byFqn);
        if (target == null || target.equals(pt.info().fqn())) {
            return;
        }
        depKinds.computeIfAbsent(pt.info().fqn() + "->" + target, k -> new TreeMap<>())
                .merge(kind, 1, Integer::sum);
    }

    /** Retourne le nom qualifié de la classe du projet visée, ou null si elle n'est pas dans le projet. */
    private String resolve(String simpleName, String pkg, Map<String, String> explicitImports,
                           Set<String> wildcardPackages, Map<String, List<String>> index,
                           Map<String, ClassInfo> byFqn) {
        List<String> candidates = index.get(simpleName);
        if (candidates == null) {
            return null;
        }
        String imported = explicitImports.get(simpleName);
        if (imported != null) {
            return candidates.contains(imported) ? imported : null;
        }
        for (String c : candidates) {
            if (byFqn.get(c).packageName().equals(pkg)) {
                return c;
            }
        }
        for (String c : candidates) {
            if (wildcardPackages.contains(byFqn.get(c).packageName())) {
                return c;
            }
        }
        return null;
    }

    /** Nature de la référence, selon l'endroit où le type apparaît. */
    private String kindOf(ClassOrInterfaceType t) {
        Node parent = t.getParentNode().orElse(null);
        if (parent instanceof ClassOrInterfaceDeclaration c) {
            if (c.getExtendedTypes().contains(t)) {
                return "EXTENDS";
            }
            if (c.getImplementedTypes().contains(t)) {
                return "IMPLEMENTS";
            }
        }
        if (parent instanceof ObjectCreationExpr) {
            return "INSTANTIATION";
        }
        if (parent instanceof Parameter) {
            return "PARAMETER";
        }
        if (parent instanceof MethodDeclaration) {
            return "RETURN_TYPE";
        }
        if (parent instanceof VariableDeclarator vd) {
            return vd.getParentNode().filter(n -> n instanceof FieldDeclaration).isPresent()
                    ? "FIELD" : "LOCAL_VARIABLE";
        }
        if (parent instanceof ClassOrInterfaceType outer) {
            return kindOf(outer); // argument générique : List<Foo> prend la nature de List<...>
        }
        return "USAGE";
    }
}