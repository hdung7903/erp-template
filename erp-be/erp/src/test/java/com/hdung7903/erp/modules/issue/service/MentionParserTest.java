package com.hdung7903.erp.modules.issue.service;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class MentionParserTest {

    @Test
    void extractsHandlesLowercasedAndDeduped() {
        assertThat(MentionParser.extractHandles("Hi @Alice and @bob.smith, @alice again!"))
                .containsExactly("alice", "bob.smith");
    }

    @Test
    void ignoresEmailAddressesAndTrailingPunctuation() {
        assertThat(MentionParser.extractHandles("mail a@b.com or ping @carol.")).containsExactly("carol");
        assertThat(MentionParser.extractHandles(null)).isEmpty();
    }

    @Test
    void handleOfEmail() {
        assertThat(MentionParser.handleOf("Dung.Ha@Corp.com")).isEqualTo("dung.ha");
        assertThat(List.of(MentionParser.handleOf(null))).containsExactly("");
    }
}
