package com.snailsploit.claudered.ui.markdown

/** Block-level markdown model produced by [parseMarkdown]. */
sealed interface MdBlock {
    data class Heading(val level: Int, val text: String) : MdBlock
    data class Paragraph(val text: String) : MdBlock
    data class Bullet(val indent: Int, val text: String) : MdBlock
    data class Ordered(val indent: Int, val number: Int, val text: String) : MdBlock
    data class Code(val language: String?, val code: String) : MdBlock
    data class Quote(val text: String) : MdBlock
    data object Rule : MdBlock
    data class Table(val headers: List<String>, val rows: List<List<String>>) : MdBlock
}

/**
 * A small, dependency-free markdown parser covering the subset used by the
 * claude-red corpus: ATX headings, fenced code, bullet/ordered lists,
 * blockquotes, horizontal rules, GFM tables, and paragraphs. Inline spans
 * (bold, italic, code, links) are resolved at render time.
 */
fun parseMarkdown(input: String): List<MdBlock> {
    val blocks = ArrayList<MdBlock>()
    val lines = input.replace("\r\n", "\n").replace("\r", "\n").split("\n")
    var i = 0
    val paragraph = StringBuilder()

    fun flushParagraph() {
        val text = paragraph.toString().trim()
        if (text.isNotEmpty()) blocks.add(MdBlock.Paragraph(text))
        paragraph.setLength(0)
    }

    while (i < lines.size) {
        val line = lines[i]
        val trimmed = line.trim()

        // Fenced code block
        val fence = FENCE.matchEntire(trimmed)
        if (fence != null) {
            flushParagraph()
            val lang = fence.groupValues[1].trim().ifBlank { null }
            val sb = StringBuilder()
            i++
            while (i < lines.size && !FENCE_CLOSE.matches(lines[i].trim())) {
                sb.appendLine(lines[i])
                i++
            }
            if (i < lines.size) i++ // consume closing fence
            blocks.add(MdBlock.Code(lang, sb.toString().trimEnd('\n')))
            continue
        }

        // Horizontal rule
        if (trimmed == "---" || trimmed == "***" || trimmed == "___") {
            flushParagraph()
            blocks.add(MdBlock.Rule)
            i++
            continue
        }

        // ATX heading
        val heading = HEADING.matchEntire(line)
        if (heading != null) {
            flushParagraph()
            blocks.add(MdBlock.Heading(heading.groupValues[1].length, heading.groupValues[2].trim()))
            i++
            continue
        }

        // GFM table: header row followed by a separator row
        if (trimmed.contains('|') && i + 1 < lines.size && TABLE_SEP.matches(lines[i + 1].trim())) {
            flushParagraph()
            val headers = splitRow(trimmed)
            val rows = ArrayList<List<String>>()
            i += 2
            while (i < lines.size && lines[i].trim().contains('|') && lines[i].isNotBlank()) {
                rows.add(splitRow(lines[i].trim()))
                i++
            }
            blocks.add(MdBlock.Table(headers, rows))
            continue
        }

        // Blockquote
        if (trimmed.startsWith(">")) {
            flushParagraph()
            val sb = StringBuilder()
            while (i < lines.size && lines[i].trim().startsWith(">")) {
                sb.appendLine(lines[i].trim().removePrefix(">").trim())
                i++
            }
            blocks.add(MdBlock.Quote(sb.toString().trim()))
            continue
        }

        // Bullet list
        val bullet = BULLET.matchEntire(line)
        if (bullet != null) {
            flushParagraph()
            val indent = bullet.groupValues[1].length / 2
            blocks.add(MdBlock.Bullet(indent, bullet.groupValues[3].trim()))
            i++
            continue
        }

        // Ordered list
        val ordered = ORDERED.matchEntire(line)
        if (ordered != null) {
            flushParagraph()
            val indent = ordered.groupValues[1].length / 2
            val num = ordered.groupValues[2].toIntOrNull() ?: 1
            blocks.add(MdBlock.Ordered(indent, num, ordered.groupValues[3].trim()))
            i++
            continue
        }

        // Blank line → paragraph break
        if (trimmed.isEmpty()) {
            flushParagraph()
            i++
            continue
        }

        // Accumulate paragraph text
        if (paragraph.isNotEmpty()) paragraph.append(' ')
        paragraph.append(trimmed)
        i++
    }
    flushParagraph()
    return blocks
}

private fun splitRow(row: String): List<String> =
    row.trim().removePrefix("|").removeSuffix("|")
        .split("|").map { it.trim() }

private val FENCE = Regex("^```+\\s*([a-zA-Z0-9_+\\-.]*)\\s*$")
private val FENCE_CLOSE = Regex("^```+\\s*$")
private val HEADING = Regex("^(#{1,6})\\s+(.*)$")
private val BULLET = Regex("^(\\s*)([-*+])\\s+(.*)$")
private val ORDERED = Regex("^(\\s*)(\\d+)[.)]\\s+(.*)$")
private val TABLE_SEP = Regex("^\\|?\\s*:?-{2,}:?\\s*(\\|\\s*:?-{2,}:?\\s*)*\\|?$")
