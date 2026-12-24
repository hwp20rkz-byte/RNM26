package com.snailsploit.claudered.data.model

/** Finding severity, highest first by [rank]. */
enum class Severity(val label: String, val rank: Int) {
    CRITICAL("Critical", 5),
    HIGH("High", 4),
    MEDIUM("Medium", 3),
    LOW("Low", 2),
    INFO("Informational", 1);

    companion object {
        fun parse(value: String?): Severity =
            entries.firstOrNull { it.name == value } ?: MEDIUM
    }
}

enum class FindingStatus(val label: String) {
    OPEN("Open"),
    TRIAGED("Triaged"),
    REPORTED("Reported"),
    REMEDIATED("Remediated"),
    ACCEPTED_RISK("Accepted risk");

    companion object {
        fun parse(value: String?): FindingStatus =
            entries.firstOrNull { it.name == value } ?: OPEN
    }
}

enum class EngagementStatus(val label: String) {
    PLANNING("Planning"),
    ACTIVE("Active"),
    REPORTING("Reporting"),
    CLOSED("Closed");

    companion object {
        fun parse(value: String?): EngagementStatus =
            entries.firstOrNull { it.name == value } ?: PLANNING
    }
}

enum class AssetType(val label: String) {
    HOST("Host"),
    NETWORK("Network"),
    WEBAPP("Web app"),
    WIRELESS("Wireless"),
    CLOUD("Cloud"),
    OTHER("Other");

    companion object {
        fun parse(value: String?): AssetType =
            entries.firstOrNull { it.name == value } ?: HOST
    }
}

enum class AssetStatus(val label: String) {
    NOT_STARTED("Not started"),
    IN_PROGRESS("In progress"),
    DONE("Done");

    companion object {
        fun parse(value: String?): AssetStatus =
            entries.firstOrNull { it.name == value } ?: NOT_STARTED
    }
}
