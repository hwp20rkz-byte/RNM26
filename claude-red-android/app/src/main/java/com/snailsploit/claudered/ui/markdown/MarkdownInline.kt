package com.snailsploit.claudered.ui.markdown

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.LinkAnnotation
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextLinkStyles
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.withLink
import androidx.compose.ui.text.withStyle

/** Colors/styles the inline renderer needs, sourced from the theme at the call site. */
data class MdInlineStyle(
    val codeText: Color,
    val codeBg: Color,
    val linkColor: Color,
)

/**
 * Converts a single markdown line/span into a styled [AnnotatedString],
 * resolving `inline code`, **bold**, *italic*, and [links](url).
 */
fun buildInline(text: String, style: MdInlineStyle): AnnotatedString = buildAnnotatedString {
    var i = 0
    val n = text.length
    while (i < n) {
        val c = text[i]
        when {
            // inline code
            c == '`' -> {
                val end = text.indexOf('`', i + 1)
                if (end > i) {
                    withStyle(
                        SpanStyle(
                            fontFamily = FontFamily.Monospace,
                            color = style.codeText,
                            background = style.codeBg,
                        )
                    ) { append(text.substring(i + 1, end)) }
                    i = end + 1
                } else { append(c); i++ }
            }
            // link [text](url)
            c == '[' -> {
                val close = text.indexOf(']', i + 1)
                if (close > i && close + 1 < n && text[close + 1] == '(') {
                    val urlEnd = text.indexOf(')', close + 2)
                    if (urlEnd > close) {
                        val label = text.substring(i + 1, close)
                        val url = text.substring(close + 2, urlEnd).trim()
                        withLink(
                            LinkAnnotation.Url(
                                url,
                                TextLinkStyles(SpanStyle(color = style.linkColor))
                            )
                        ) { appendInlineEmphasis(label, style) }
                        i = urlEnd + 1
                    } else { append(c); i++ }
                } else { append(c); i++ }
            }
            // bold **text** or __text__
            (c == '*' && i + 1 < n && text[i + 1] == '*') ||
                (c == '_' && i + 1 < n && text[i + 1] == '_') -> {
                val marker = "" + c + c
                val end = text.indexOf(marker, i + 2)
                if (end > i) {
                    withStyle(SpanStyle(fontWeight = FontWeight.Bold)) {
                        append(text.substring(i + 2, end))
                    }
                    i = end + 2
                } else { append(c); i++ }
            }
            // italic *text* or _text_
            (c == '*' || c == '_') -> {
                val end = text.indexOf(c, i + 1)
                if (end > i && end != i + 1) {
                    withStyle(SpanStyle(fontStyle = FontStyle.Italic)) {
                        append(text.substring(i + 1, end))
                    }
                    i = end + 1
                } else { append(c); i++ }
            }
            else -> { append(c); i++ }
        }
    }
}

/** Lightweight bold/italic pass used for link labels (no nested links). */
private fun AnnotatedString.Builder.appendInlineEmphasis(text: String, style: MdInlineStyle) {
    append(buildInline(text, style))
}
