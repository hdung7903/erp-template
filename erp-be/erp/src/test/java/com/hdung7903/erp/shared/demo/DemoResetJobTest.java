package com.hdung7903.erp.shared.demo;

import com.hdung7903.erp.modules.project.repository.ProjectRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import static org.junit.jupiter.api.Assertions.assertEquals;

@SpringBootTest(properties = "app.demo.enabled=true")
@Transactional
class DemoResetJobTest {

    @Autowired DemoResetJob job;
    @Autowired ProjectRepository projectRepository;
    @Autowired EntityManager em;

    @Test
    void wipesVisitorDataAndRestoresPristineDemoSet() {
        em.createNativeQuery("UPDATE projects SET name = 'vandalised'").executeUpdate();
        em.flush();
        em.clear();

        job.resetBusinessData();
        em.flush();
        em.clear();

        assertEquals(2, projectRepository.count());
        assertEquals(0, projectRepository.findAll().stream().filter(p -> "vandalised".equals(p.getName())).count());
    }
}
