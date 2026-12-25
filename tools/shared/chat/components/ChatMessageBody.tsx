import React from 'react';
import ReactMarkdown from 'react-markdown';
import gfm from 'remark-gfm';
import breaks from 'remark-breaks';
import {Prism as SyntaxHighlighter} from 'react-syntax-highlighter';
import {oneLight} from 'react-syntax-highlighter/dist/cjs/styles/prism';
import {Box, Flex, Image, ThemeUIStyleObject} from 'theme-ui';
import {Attachment} from '../helpers/types';
import CustomEmoji from './CustomEmoji';

const allowedElements = [
  'br', 'p', 'em', 'strong', 'blockquote', 'del', 'a', 'img', 'ul', 'ol',
  'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'code', 'pre', 'hr', 'table',
  'thead', 'tbody', 'tr', 'th', 'td', 'input', 'span',
];

// Modern react-markdown uses HAST components instead of an AST text renderer.
// Wrap regular text nodes to preserve Floating Chat's escaped Twemoji rendering;
// leave code blocks and formatting whitespace in the original text form.
function wrapMarkdownText() {
  return (tree: any) => {
    const visit = (node: any) => {
      if (!Array.isArray(node.children) || ['code', 'pre'].includes(node.tagName)) return;
      node.children = node.children.map((child: any) => {
        if (child.type === 'text' && child.value.trim()) {
          return {type: 'element', tagName: 'span', properties: {dataChatText: true}, children: [child]};
        }
        visit(child);
        return child;
      });
    };
    visit(tree);
  };
}

const markdownComponents = {
  span: ({node, children, ...props}: any) => node?.properties?.dataChatText
    ? <CustomEmoji text={String(children)} className="message-text" />
    : <span {...props}>{children}</span>,
  img: ({node, ...props}: any) => (
    <img {...props} style={{maxWidth: '100%', maxHeight: 400, borderRadius: 4}} />
  ),
  a: ({node, ...props}: any) => (
    <a {...props} target="_blank" rel="noopener noreferrer" />
  ),
  table: ({children}: any) => (
    <div className="Text--markdown-table-wrap">
      <table className="Text--markdown-table">{children}</table>
    </div>
  ),
  hr: () => <hr className="Text--markdown-hr" />,
  code: ({node, children}: any) => (
    <code className="Text--markdown-inline-code">{children}</code>
  ),
  pre: ({children}: any) => {
    const code = React.Children.toArray(children)[0] as React.ReactElement<any>;
    const language = code?.props?.className?.match(/language-([^ ]+)/)?.[1];
    const text = String(code?.props?.children || '').replace(/\n$/, '');
    if (language) {
      return (
        <SyntaxHighlighter language={language} style={oneLight} PreTag="div"
          customStyle={{margin: '8px 0', padding: '12px', borderRadius: 6, fontSize: 13, lineHeight: 1.45}}
          codeTagProps={{style: {fontFamily: 'inherit'}}}>
          {text}
        </SyntaxHighlighter>
      );
    }
    return <pre className="Text--markdown-pre"><code>{text}</code></pre>;
  },
  li: ({node, children, className, ...rest}: any) => (
    className?.includes('task-list-item')
      ? <li {...rest} className="Text--markdown-task" style={{listStyle: 'none', marginLeft: -20}}>{children}</li>
      : <li {...rest} className={className}>{children}</li>
  ),
  input: ({node, type, checked}: any) => (
    type === 'checkbox' ? <input type="checkbox" checked={checked} readOnly style={{marginRight: 6}} /> : null
  ),
};

// Chat text can also be placed inside a product-specific message bubble or
// information panel. The default keeps Floating Chat's established wrapper.
export function ChatMarkdown({content, className, interactiveLinks = true, wrap = true, nativeEmoji = false}: {
  content: string;
  className?: string;
  interactiveLinks?: boolean;
  wrap?: boolean;
  nativeEmoji?: boolean;
}) {
  const markdown = (
    <ReactMarkdown
      allowedElements={allowedElements}
      components={interactiveLinks ? markdownComponents : {...markdownComponents, a: ({children}) => <span>{children}</span>}}
      remarkPlugins={[gfm, breaks]}
      rehypePlugins={nativeEmoji ? [] : [wrapMarkdownText]}
    >
      {content}
    </ReactMarkdown>
  );
  return wrap ? <div className={`Text--markdown ${className || ''}`}>{markdown}</div> : markdown;
}

const ChatMessageAttachment = ({
  attachment,
  interactive,
}: {
  attachment: Attachment;
  interactive: boolean;
}) => {
  const {
    id,
    filename,
    file_url: fileUrl,
    content_type: contentType,
  } = attachment;
  const isImageFile = contentType.indexOf('image') !== -1;
  if (!interactive) return <Box mb={1}>{filename}</Box>;

  return (
    <Box key={id} mb={1}>
      <a
        href={fileUrl}
        style={{
          textDecoration: 'underline',
        }}
        target="_blank"
        rel="noopener noreferrer"
      >
        {isImageFile && false ? (
          <Box>
            <Image alt={filename} src={fileUrl} />
          </Box>
        ) : (
          filename
        )}
      </a>
    </Box>
  );
};

// The shape of a bubble: what a message is drawn in and, in `QuickReplies`,
// what the guest can send with one click.
export const bubbleShape = {
  px: '14px',
  py: 2,
  borderRadius: '16px',
  fontSize: '16px',
  maxWidth: '80%',
};

type ChatMessageBodyProps = {
  className?: string;
  content: string;
  sx?: object;
  attachments?: Array<Attachment>;
  timestamp?: React.ReactNode;
  feedback?: React.ReactNode;
  interactiveLinks?: boolean;
  tail?: boolean;
};

const ChatMessageBody = ({
  className,
  content,
  sx,
  attachments = [],
  timestamp,
  feedback,
  interactiveLinks = true,
  tail,
}: ChatMessageBodyProps) => {
  const parsedSx: ThemeUIStyleObject = {
    ...bubbleShape,
    position: 'relative',
    ...(tail
      ? {
          borderBottomLeftRadius: 0,
          '::before': {
            content: '""',
            position: 'absolute',
            left: '-8px',
            bottom: 0,
            width: 24,
            height: 14,
            backgroundColor: 'inherit',
            clipPath: 'polygon(100% 0, 100% 100%, 0 100%)',
          },
        }
      : {}),
    p: {mb: 0},
    ul: {my: 2},
    ol: {my: 2},
    blockquote: {
      px: 2,
      borderLeft: '3px solid',
      mb: 0,
    },
    ...sx,
  };

  return (
    <Box sx={parsedSx} data-chat-bubble="true">
      <ChatMarkdown content={content} className={className} interactiveLinks={interactiveLinks} />
      {attachments && attachments.length > 0 && (
        <Box mt={2} className={`Text--markdown ${className || ''}`}>
          {attachments.map((attachment) => {
            return (
              <ChatMessageAttachment
                key={attachment.id}
                attachment={attachment}
                interactive={interactiveLinks}
              />
            );
          })}
        </Box>
      )}
      {(timestamp || feedback) && (
        <Flex
          data-chat-meta="true"
          sx={{
            alignItems: 'center',
            justifyContent: feedback
              ? timestamp
                ? 'space-between'
                : 'flex-start'
              : 'flex-end',
            mt: 1,
          }}
        >
          {feedback}
          {timestamp}
        </Flex>
      )}
    </Box>
  );
};

export default ChatMessageBody;
