#include "tree_sitter/parser.h"

enum TokenType {
  SAME_LINE_TYPE,
  SAME_LINE_VALUE,
};

void *tree_sitter_abyss_external_scanner_create(void) { return NULL; }
void tree_sitter_abyss_external_scanner_destroy(void *payload) { (void)payload; }
unsigned tree_sitter_abyss_external_scanner_serialize(void *payload, char *buffer) {
  (void)payload;
  (void)buffer;
  return 0;
}
void tree_sitter_abyss_external_scanner_deserialize(void *payload, const char *buffer, unsigned length) {
  (void)payload;
  (void)buffer;
  (void)length;
}

static bool is_type_start(int32_t c) {
  return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c == '_' ||
         c == '(' || c == '&' || c == '*' || c == '[' || c == '@' || c == '#';
}

bool tree_sitter_abyss_external_scanner_scan(void *payload, TSLexer *lexer, const bool *valid_symbols) {
  (void)payload;
  if (!valid_symbols[SAME_LINE_TYPE] && !valid_symbols[SAME_LINE_VALUE]) return false;
  if (valid_symbols[SAME_LINE_TYPE] && valid_symbols[SAME_LINE_VALUE]) return false;
  lexer->mark_end(lexer);
  while (lexer->lookahead == ' ' || lexer->lookahead == '\t') {
    lexer->advance(lexer, true);
  }
  int32_t c = lexer->lookahead;
  if (lexer->eof(lexer) || c == '\n' || c == '\r' || c == '}' || c == ',' || c == ')' || c == ']') {
    return false;
  }
  if (c == '-') {
    lexer->advance(lexer, true);
    if (lexer->lookahead == '-') return false;
  }
  if (valid_symbols[SAME_LINE_TYPE]) {
    if (!is_type_start(c)) return false;
    lexer->result_symbol = SAME_LINE_TYPE;
    return true;
  }
  lexer->result_symbol = SAME_LINE_VALUE;
  return true;
}
