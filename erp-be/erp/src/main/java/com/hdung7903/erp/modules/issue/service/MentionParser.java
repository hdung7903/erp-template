package com.hdung7903.erp.modules.issue.service;

import java.util.LinkedHashSet;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Extracts {@code @handle} tokens from comment text. A handle is the part of an email before '@'. */
public final class MentionParser {

    // '@' must not follow a word char, so "a@b.com" (an email address) is not a mention.
    private static final Pattern TOKEN = Pattern.compile("(?<![\\w.@])@([A-Za-z0-9][A-Za-z0-9._-]{0,63})");

    private MentionParser() {}

    public static Set<String> extractHandles(String content) {
        Set<String> handles = new LinkedHashSet<>();
        if (content == null) return handles;
        Matcher m = TOKEN.matcher(content);
        while (m.find()) {
            String h = m.group(1).replaceAll("[._-]+$", "").toLowerCase();
            if (!h.isEmpty()) handles.add(h);
        }
        return handles;
    }

    public static String handleOf(String email) {
        if (email == null) return "";
        int at = email.indexOf('@');
        return (at < 0 ? email : email.substring(0, at)).toLowerCase();
    }
}
