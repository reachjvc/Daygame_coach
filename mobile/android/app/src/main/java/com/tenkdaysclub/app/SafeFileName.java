package com.tenkdaysclub.app;

/** The file name the page chooses for a download is not trusted: no folders, no odd characters (FileSavePlugin). */
final class SafeFileName {

    private SafeFileName() {}

    static String clean(String raw) {
        String name = raw == null ? "" : raw.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_").trim();
        if (name.isEmpty() || name.startsWith(".")) name = "download" + name;
        return name.length() > 100 ? name.substring(name.length() - 100) : name;
    }
}
