package com.fleetdocs.alert;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SchedulerRunRepository extends JpaRepository<SchedulerRun, UUID> {

    Optional<SchedulerRun> findFirstByOrderByStartedAtDesc();
}
