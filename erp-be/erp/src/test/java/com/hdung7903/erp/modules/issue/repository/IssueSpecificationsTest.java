package com.hdung7903.erp.modules.issue.repository;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

class IssueSpecificationsTest {

    @Test
    void joinsWordsAsAndedPrefixTerms() {
        assertEquals("login:* & bug:*", IssueSpecifications.toTsQuery("Login  BUG"));
    }

    @Test
    void stripsTsqueryOperatorCharacters() {
        assertEquals("a:* & b:*", IssueSpecifications.toTsQuery("a & b"));
        assertEquals("a:* & b:*", IssueSpecifications.toTsQuery("a | b"));
        assertEquals("foo:*", IssueSpecifications.toTsQuery("!foo"));
        assertEquals("foo:*", IssueSpecifications.toTsQuery("(foo)"));
        assertEquals("foo:* & bar:*", IssueSpecifications.toTsQuery("foo:bar"));
        assertEquals("foo:*", IssueSpecifications.toTsQuery("foo:*"));
        assertEquals("o:* & reilly:*", IssueSpecifications.toTsQuery("o'reilly"));
        assertEquals("x:* & y:*", IssueSpecifications.toTsQuery("x' ) | ( y:*"));
    }

    @Test
    void onlyWordQueriesAreRanked() {
        org.junit.jupiter.api.Assertions.assertTrue(IssueSpecifications.isRanked("login"));
        org.junit.jupiter.api.Assertions.assertFalse(IssueSpecifications.isRanked("%"));
        org.junit.jupiter.api.Assertions.assertFalse(IssueSpecifications.isRanked("  "));
        org.junit.jupiter.api.Assertions.assertFalse(IssueSpecifications.isRanked(null));
    }

    @Test
    void keepsUnicodeVietnameseLetters() {
        assertEquals("đăng:* & nhập:* & lỗi:*", IssueSpecifications.toTsQuery("Đăng nhập, LỖI!"));
    }

    @Test
    void returnsNullWithoutWordCharacters() {
        assertNull(IssueSpecifications.toTsQuery("&|!():*'%"));
        assertNull(IssueSpecifications.toTsQuery("   "));
        assertNull(IssueSpecifications.toTsQuery(""));
    }
}
