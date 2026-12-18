package com.hdung7903.erp.modules.resource.dto;

import lombok.Builder;
import lombok.Getter;

import java.util.List;
import java.util.UUID;

/** A person matching a skill search, with how much of the next weeks they have free. */
@Getter
@Builder
public class PersonDto {
    private UUID userId;
    private String userName;
    private String department;
    private String level;
    private List<Skill> skills;
    /** Average free capacity (capacity − allocated, min 0) over the searched weeks, in percent. */
    private int avgFreePercent;
    private boolean overbooked;

    @Getter
    @Builder
    public static class Skill {
        private String name;
        private String proficiency;
    }
}
