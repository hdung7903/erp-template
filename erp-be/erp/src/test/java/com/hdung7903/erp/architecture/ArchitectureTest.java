package com.hdung7903.erp.architecture;

import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;

/** Guards the layering described in docs/architecture.md and ADR-0001. */
@AnalyzeClasses(packages = "com.hdung7903.erp", importOptions = ImportOption.DoNotIncludeTests.class)
class ArchitectureTest {

    @ArchTest
    static final ArchRule controllersDoNotTouchRepositories = noClasses()
            .that().resideInAPackage("..controller..")
            .should().dependOnClassesThat().resideInAPackage("..repository..")
            .because("controllers go through services so rules and transactions live in one place");

    @ArchTest
    static final ArchRule servicesDoNotDependOnControllers = noClasses()
            .that().resideInAPackage("..service..")
            .should().dependOnClassesThat().resideInAPackage("..controller..");

    @ArchTest
    static final ArchRule entitiesDoNotDependOnWebOrServices = noClasses()
            .that().resideInAPackage("..entity..")
            .should().dependOnClassesThat().resideInAnyPackage("..controller..", "..service..");

    @ArchTest
    static final ArchRule sharedDoesNotDependOnFeatureModulesExceptDemoAndSecurityHandlers = noClasses()
            .that().resideInAPackage("..erp.shared..")
            .and().resideOutsideOfPackages("..shared.demo..", "..shared.websocket..", "..shared.security..", "..shared.audit..", "..shared.repository..")
            .should().dependOnClassesThat().resideInAPackage("..erp.modules..controller..");
}
