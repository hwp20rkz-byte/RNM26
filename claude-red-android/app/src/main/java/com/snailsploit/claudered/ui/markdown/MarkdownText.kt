package com.snailsploit.claudered.ui.markdown

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.outlined.ContentCopy
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay

@Composable
fun mdInlineStyle(): MdInlineStyle = MdInlineStyle(
    codeText = MaterialTheme.colorScheme.onSurface,
    codeBg = MaterialTheme.colorScheme.surfaceVariant,
    linkColor = MaterialTheme.colorScheme.primary,
)

/** Renders a parsed markdown corpus into a scrollable [Column]. For long docs
 *  prefer rendering [parseMarkdown] output inside a LazyColumn via [MarkdownBlock]. */
@Composable
fun MarkdownText(markdown: String, modifier: Modifier = Modifier) {
    val blocks = remember(markdown) { parseMarkdown(markdown) }
    Column(modifier) {
        blocks.forEach { MarkdownBlock(it) }
    }
}

@Composable
fun MarkdownBlock(block: MdBlock, modifier: Modifier = Modifier) {
    val style = mdInlineStyle()
    when (block) {
        is MdBlock.Heading -> {
            val (textStyle, top) = when (block.level) {
                1 -> MaterialTheme.typography.headlineSmall to 20.dp
                2 -> MaterialTheme.typography.titleLarge to 18.dp
                3 -> MaterialTheme.typography.titleMedium to 14.dp
                else -> MaterialTheme.typography.titleSmall to 10.dp
            }
            Text(
                text = buildInline(block.text, style),
                style = textStyle,
                fontWeight = FontWeight.SemiBold,
                color = if (block.level <= 2) MaterialTheme.colorScheme.primary
                else MaterialTheme.colorScheme.onSurface,
                modifier = modifier.fillMaxWidth().padding(top = top, bottom = 4.dp),
            )
        }

        is MdBlock.Paragraph -> Text(
            text = buildInline(block.text, style),
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = modifier.fillMaxWidth().padding(vertical = 4.dp),
        )

        is MdBlock.Bullet -> ListRow(
            prefix = "•",
            indent = block.indent,
            content = buildInline(block.text, style),
            modifier = modifier,
        )

        is MdBlock.Ordered -> ListRow(
            prefix = "${block.number}.",
            indent = block.indent,
            content = buildInline(block.text, style),
            modifier = modifier,
        )

        is MdBlock.Quote -> Box(
            modifier
                .fillMaxWidth()
                .padding(vertical = 6.dp)
                .border(
                    width = 0.dp,
                    color = Color.Transparent,
                    shape = RoundedCornerShape(6.dp),
                )
                .background(MaterialTheme.colorScheme.surfaceVariant, RoundedCornerShape(6.dp))
        ) {
            Row(Modifier.padding(start = 0.dp)) {
                Box(
                    Modifier
                        .width(3.dp)
                        .background(MaterialTheme.colorScheme.primary)
                )
                Text(
                    text = buildInline(block.text, style),
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(12.dp),
                )
            }
        }

        MdBlock.Rule -> Box(
            modifier
                .fillMaxWidth()
                .padding(vertical = 12.dp)
                .height(1.dp)
                .background(MaterialTheme.colorScheme.outlineVariant)
        )

        is MdBlock.Code -> CodeBlock(block, modifier)

        is MdBlock.Table -> MarkdownTable(block, style, modifier)
    }
}

@Composable
private fun ListRow(
    prefix: String,
    indent: Int,
    content: AnnotatedString,
    modifier: Modifier = Modifier,
) {
    Row(
        modifier
            .fillMaxWidth()
            .padding(start = (8 + indent * 16).dp, top = 2.dp, bottom = 2.dp),
        verticalAlignment = Alignment.Top,
    ) {
        Text(
            text = prefix,
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.primary,
            fontWeight = FontWeight.Bold,
            modifier = Modifier.width(22.dp),
        )
        Text(
            text = content,
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}

@Composable
private fun CodeBlock(block: MdBlock.Code, modifier: Modifier = Modifier) {
    val clipboard = LocalClipboardManager.current
    var copied by remember { mutableStateOf(false) }
    LaunchedEffect(copied) {
        if (copied) { delay(1600); copied = false }
    }
    val scroll = rememberScrollState()
    Column(
        modifier
            .fillMaxWidth()
            .padding(vertical = 8.dp)
            .background(
                MaterialTheme.colorScheme.surfaceContainerHighest,
                RoundedCornerShape(10.dp),
            )
            .border(1.dp, MaterialTheme.colorScheme.outlineVariant, RoundedCornerShape(10.dp))
    ) {
        Row(
            Modifier.fillMaxWidth().padding(start = 12.dp, end = 4.dp, top = 2.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Text(
                text = block.language?.uppercase() ?: "CODE",
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.primary,
                fontFamily = FontFamily.Monospace,
            )
            IconButton(onClick = {
                clipboard.setText(AnnotatedString(block.code))
                copied = true
            }) {
                Icon(
                    imageVector = if (copied) Icons.Filled.Check else Icons.Outlined.ContentCopy,
                    contentDescription = if (copied) "Copied" else "Copy code",
                    tint = if (copied) MaterialTheme.colorScheme.primary
                    else MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
        Box(Modifier.fillMaxWidth().horizontalScroll(scroll)) {
            Text(
                text = block.code,
                style = MaterialTheme.typography.bodySmall,
                fontFamily = FontFamily.Monospace,
                fontSize = 13.sp,
                color = MaterialTheme.colorScheme.onSurface,
                modifier = Modifier.padding(start = 12.dp, end = 12.dp, bottom = 12.dp, top = 2.dp),
            )
        }
    }
}

@Composable
private fun MarkdownTable(block: MdBlock.Table, style: MdInlineStyle, modifier: Modifier = Modifier) {
    val scroll = rememberScrollState()
    Column(
        modifier
            .fillMaxWidth()
            .padding(vertical = 8.dp)
            .horizontalScroll(scroll)
            .border(1.dp, MaterialTheme.colorScheme.outlineVariant, RoundedCornerShape(8.dp))
    ) {
        // Header
        Row(Modifier.background(MaterialTheme.colorScheme.surfaceVariant)) {
            block.headers.forEach { h ->
                Text(
                    text = buildInline(h, style),
                    style = MaterialTheme.typography.labelMedium,
                    fontWeight = FontWeight.Bold,
                    color = MaterialTheme.colorScheme.onSurface,
                    modifier = Modifier.width(160.dp).padding(8.dp),
                )
            }
        }
        block.rows.forEachIndexed { idx, row ->
            Row(
                Modifier.background(
                    if (idx % 2 == 0) MaterialTheme.colorScheme.surface
                    else MaterialTheme.colorScheme.surfaceContainerLow
                )
            ) {
                for (ci in block.headers.indices) {
                    Text(
                        text = buildInline(row.getOrElse(ci) { "" }, style),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.width(160.dp).padding(8.dp),
                    )
                }
            }
        }
    }
}

/** 1px divider helper for the Rule block. */
private fun Modifier.height1(): Modifier = this.then(Modifier.padding(top = 1.dp))
