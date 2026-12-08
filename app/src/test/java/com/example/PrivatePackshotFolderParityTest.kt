package com.example

import com.example.ui.components.isPreservedPackshotFolder
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class PrivatePackshotFolderParityTest {
    @Test fun vettedDecember8OverlaysAreDiscoveredInDetailView() {
        listOf("109", "112", "113", "115", "119", "121").forEach {
            assertTrue(isPreservedPackshotFolder("20261208-v${it}private"))
        }
    }
    @Test fun legacyFoldersAreRetainedAndUnreviewedNewFoldersRejected() {
        assertTrue(isPreservedPackshotFolder("20261206"))
        assertTrue(isPreservedPackshotFolder("20261206-v105private"))
        assertTrue(isPreservedPackshotFolder("20261207-v83private"))
        assertFalse(isPreservedPackshotFolder("20261208-v122private"))
        assertFalse(isPreservedPackshotFolder("20261208-v123private"))
        assertFalse(isPreservedPackshotFolder("20261208-other"))
        assertFalse(isPreservedPackshotFolder("../20261208-v121private"))
    }
}
