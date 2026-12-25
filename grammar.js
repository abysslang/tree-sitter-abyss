const PREC = {
  CONTROL: 0,
  CONST_DEF: 1,
  ASSIGN: 2,
  VAR_DEF: 3,
  LOGIC_OR: 4,
  LOGIC_AND: 5,
  COMPARE: 6,
  TYPED_LIT: 7,
  BIT_OR: 8,
  BIT_XOR: 9,
  BIT_AND: 10,
  SHIFT: 11,
  TERM: 12,
  FACTOR: 13,
  CAST: 14,
  UNARY: 15,
  CALL: 16,
  MEMBER: 17,
};

module.exports = grammar({
  name: 'abyss',

  extras: $ => [
    /\s/,
    $.comment,
  ],

  externals: $ => [
    $._same_line_type,
    $._same_line_value,
  ],

  conflicts: $ => [
    [$.for_expression],
    [$._pattern, $._non_block_expression],
    [$._non_block_expression, $._type],
    [$._expression, $.match_arm],
    [$._non_block_expression, $._enum_item],
    [$._statement, $._enum_item],
    [$.block, $.enum_expression],
    [$.enum_variant, $._non_block_expression],
    [$.extern_expression],
    [$.parameter, $._type],
    [$.parameter, $._type, $._non_block_expression],
    [$.parameter_group, $._type],
  ],

  word: $ => $.identifier,

  rules: {
    source_file: $ => repeat(seq($._statement, optional(','))),

    _statement: $ => choice(
      $.binding_declaration,
      $.variable_declaration,
      $.expression_statement,
    ),

    comment: _ => token(seq('--', /[^\r\n]*/)),

    binding_declaration: $ => prec.right(PREC.CONST_DEF, seq(
      field('name', $.identifier),
      '::',
      field('value', $._expression),
    )),

    variable_declaration: $ => prec.right(PREC.VAR_DEF, choice(
      seq(
        field('pattern', $._pattern),
        ':=',
        field('value', $._expression),
      ),
      seq(
        field('name', $.identifier),
        ':',
        field('type', $._type),
        optional(seq(
          choice('=', ':'),
          field('value', $._expression),
        )),
      ),
    )),

    _pattern: $ => choice(
      $.identifier,
      $.tuple_initializer,
      $.struct_initializer,
      $.array_initializer,
      $.typed_literal,
    ),

    return_expression: $ => prec.right(PREC.CONTROL, seq(
      'ret',
      optional(seq($._same_line_value, field('value', $._expression))),
    )),

    defer_expression: $ => prec.right(PREC.CONTROL, seq(
      'defer',
      $._same_line_value,
      field('value', $._expression),
    )),

    break_expression: $ => prec.right(PREC.CONTROL, seq(
      'break',
      optional(seq($._same_line_value, field('value', $._expression))),
    )),

    continue_expression: _ => 'cont',

    expression_statement: $ => $._expression,

    block: $ => seq(
      '{',
      repeat(seq($._statement, optional(','))),
      '}',
    ),

    _expression: $ => choice(
      $.block,
      $._non_block_expression,
    ),

    _non_block_expression: $ => choice(
      $.assignment_expression,
      $.binary_expression,
      $.unary_expression,
      $.cast_expression,
      $.call_expression,
      $.builtin_expression,
      $.index_expression,
      $.field_expression,
      $.contextual_member,
      $.typed_literal,
      $.struct_initializer,
      $.tuple_initializer,
      $.array_initializer,
      $.function_expression,
      $.function_type,
      $.extern_expression,
      $.struct_expression,
      $.nominal_tuple,
      $.enum_expression,
      $.if_expression,
      $.while_expression,
      $.for_expression,
      $.match_expression,
      $.comptime_expression,
      $.splice_expression,
      $.array_type,
      $.tuple_type,
      $.parenthesized_expression,
      $.return_expression,
      $.defer_expression,
      $.break_expression,
      $.continue_expression,
      $.identifier,
      $.literal,
    ),

    assignment_expression: $ => prec.right(PREC.ASSIGN, seq(
      field('left', $._expression),
      field('operator', choice(
        '=', '+=', '-=', '*=', '/=', '%=',
        '&=', '|=', '^=', '<<=', '>>=',
      )),
      field('right', $._expression),
    )),

    binary_expression: $ => choice(
      ...[
        ['or', PREC.LOGIC_OR],
        ['and', PREC.LOGIC_AND],
        ['==', PREC.COMPARE],
        ['!=', PREC.COMPARE],
        ['<', PREC.COMPARE],
        ['<=', PREC.COMPARE],
        ['>', PREC.COMPARE],
        ['>=', PREC.COMPARE],
        ['|', PREC.BIT_OR],
        ['^', PREC.BIT_XOR],
        ['&', PREC.BIT_AND],
        ['<<', PREC.SHIFT],
        ['>>', PREC.SHIFT],
        ['+', PREC.TERM],
        ['-', PREC.TERM],
        ['*', PREC.FACTOR],
        ['/', PREC.FACTOR],
        ['%', PREC.FACTOR],
      ].map(([op, p]) => prec.left(p, seq(
        field('left', $._expression),
        field('operator', op),
        field('right', $._expression),
      )))
    ),

    unary_expression: $ => prec.right(PREC.UNARY, seq(
      field('operator', choice('-', 'not', '~', '&', '*')),
      field('argument', $._expression),
    )),

    cast_expression: $ => prec.left(PREC.CAST, seq(
      field('value', $._expression),
      'as',
      field('type', $._type),
    )),

    call_expression: $ => prec.left(PREC.CALL, seq(
      field('function', $._expression),
      field('arguments', $.argument_list),
    )),

    builtin_expression: $ => prec.left(PREC.CALL, seq(
      '@',
      field('name', $.identifier),
      field('arguments', $.argument_list),
    )),

    argument_list: $ => seq(
      token.immediate('('),
      repeat(seq(choice($.type_pattern, $._expression), optional(','))),
      ')',
    ),

    index_expression: $ => prec.left(PREC.CALL, seq(
      field('argument', $._expression),
      token.immediate('['),
      field('index', $._expression),
      ']',
    )),

    field_expression: $ => prec.left(PREC.MEMBER, seq(
      field('argument', $._expression),
      token.immediate('.'),
      field('field', choice($.identifier, $.tuple_index)),
    )),

    contextual_member: $ => prec.right(PREC.MEMBER, seq(
      '.',
      field('field', choice($.identifier, $.tuple_index)),
    )),

    tuple_index: _ => /[0-9]+(\.[0-9]+)*/,

    typed_literal: $ => prec.left(PREC.TYPED_LIT, seq(
      field('type', $._type),
      token.immediate('.'),
      field('literal', choice(
        seq('{', repeat(seq(choice($.field_initializer, $._expression), optional(','))), '}'),
        seq('(', repeat(seq($._expression, optional(','))), ')'),
        seq('[', repeat(seq($._expression, optional(','))), ']'),
      )),
    )),

    struct_initializer: $ => seq(
      '.',
      '{',
      repeat(seq(choice($.field_initializer, $._expression), optional(','))),
      '}',
    ),

    field_initializer: $ => prec(PREC.VAR_DEF, seq(
      field('name', $.identifier),
      ':',
      field('value', $._expression),
    )),

    tuple_initializer: $ => seq(
      '.',
      '(',
      repeat(seq($._expression, optional(','))),
      ')',
    ),

    array_initializer: $ => seq(
      '.',
      '[',
      repeat(seq($._expression, optional(','))),
      ']',
    ),

    function_expression: $ => prec(PREC.CONTROL, seq(
      'fn',
      field('parameters', $.parameter_list),
      optional(seq($._same_line_type, field('return_type', $._type))),
      field('body', $.block),
    )),

    function_type: $ => prec.right(PREC.UNARY, seq(
      '&',
      'fn',
      field('parameters', $.parameter_list),
      optional(seq($._same_line_type, field('return_type', $._type))),
    )),

    extern_expression: $ => seq(
      'extern',
      optional(field('header', $.extern_header)),
      optional(field('symbol', $.string)),
      optional(field('import_name', $.string)),
      choice(
        seq(
          'fn',
          field('parameters', $.parameter_list),
          optional(seq($._same_line_type, field('return_type', $._type))),
          optional(field('body', $.block)),
        ),
        seq(
          '&',
          'fn',
          field('parameters', $.parameter_list),
          optional(seq($._same_line_type, field('return_type', $._type))),
        ),
        $.struct_expression,
      ),
    ),

    extern_header: $ => seq(
      '[',
      field('path', $.string),
      ']',
    ),

    parameter_list: $ => seq(
      '(',
      repeat(seq(choice($.parameter_group, $.parameter), optional(','))),
      ')',
    ),

    parameter_group: $ => seq(
      optional('cmpt'),
      field('name', $.identifier),
      repeat1(seq(',', field('name', $.identifier))),
      field('type', $._type),
    ),

    parameter: $ => choice(
      seq(
        optional('cmpt'),
        field('name', $.identifier),
        field('type', $._type),
      ),
      field('type', $.type_pattern),
      field('type', $._type),
    ),

    type_pattern: $ => prec.right(PREC.VAR_DEF, seq(
      field('name', $.identifier),
      ':',
      field('type', $._type),
    )),

    struct_expression: $ => seq(
      'struct',
      '{',
      repeat(seq($._struct_item, optional(','))),
      '}',
    ),

    _struct_item: $ => choice(
      $.splice_expression,
      $.binding_declaration,
      $.struct_field,
    ),

    struct_field: $ => seq(
      field('name', $.identifier),
      repeat(seq(',', field('name', $.identifier))),
      field('type', $._type),
    ),

    nominal_tuple: $ => seq(
      'struct',
      '(',
      repeat(seq($._type, optional(','))),
      ')',
    ),

    enum_expression: $ => seq(
      'enum',
      optional(field('backing_type', $._type)),
      '{',
      repeat(seq($._enum_item, optional(','))),
      '}',
    ),

    _enum_item: $ => choice(
      $.splice_expression,
      $.binding_declaration,
      $.enum_variant,
    ),

    enum_variant: $ => seq(
      field('name', $.identifier),
      optional(seq('=', field('value', $._expression))),
    ),

    if_expression: $ => prec.right(PREC.CONTROL, seq(
      'if',
      field('condition', $._expression),
      field('consequence', $._expression),
      optional(seq(
        'else',
        field('alternative', $._expression),
      )),
    )),

    while_expression: $ => prec.right(PREC.CONTROL, seq(
      'while',
      field('condition', $._expression),
      field('body', $._expression),
      optional(seq(
        'else',
        field('alternative', $._expression),
      )),
    )),

    for_expression: $ => prec.right(PREC.CONTROL, seq(
      'for',
      field('variables', repeat1(seq($._pattern, optional(',')))),
      'in',
      field('iterators', repeat1(seq($._expression, optional(',')))),
      field('body', $._expression),
      optional(seq(
        'else',
        field('alternative', $._expression),
      )),
    )),

    match_expression: $ => seq(
      'match',
      choice(
        seq(
          field('binder', $._pattern),
          'in',
          field('value', $._expression),
        ),
        field('value', $._expression),
      ),
      '{',
      repeat(seq($.match_arm, optional(','))),
      '}',
    ),

    match_arm: $ => choice(
      seq(
        'else',
        field('body', $._expression),
      ),
      seq(
        field('pattern', repeat1(seq($._non_block_expression, optional(',')))),
        field('body', $.block),
      ),
    ),

    comptime_expression: $ => prec.right(PREC.UNARY, seq(
      'cmpt',
      field('body', $._expression),
    )),

    splice_expression: $ => prec.right(PREC.UNARY, seq(
      field('level', $.splice_level),
      field('body', $._expression),
    )),

    _type: $ => choice(
      $.union_type,
      $.pointer_type,
      $.function_type,
      $.array_type,
      $.tuple_type,
      $.struct_expression,
      $.nominal_tuple,
      $.enum_expression,
      $.builtin_expression,
      $.generic_type,
      $.field_expression,
      alias($.type_comptime_expression, $.comptime_expression),
      alias($.type_splice_expression, $.splice_expression),
      $.if_expression,
      $.match_expression,
      $.type_pattern,
      $.identifier,
      $.parenthesized_type,
    ),

    type_comptime_expression: $ => prec.right(PREC.UNARY, seq(
      'cmpt',
      field('body', $._type),
    )),

    type_splice_expression: $ => prec.right(PREC.UNARY, seq(
      field('level', $.splice_level),
      field('body', choice($.string, $.raw_string, $.parenthesized_expression, $._type)),
    )),

    splice_level: _ => token(repeat1('#')),

    union_type: $ => prec.left(PREC.BIT_OR, seq(
      field('left', $._type),
      '|',
      field('right', $._type),
    )),

    pointer_type: $ => prec.right(PREC.UNARY, seq(
      choice('&', '*'),
      field('type', $._type),
    )),

    generic_type: $ => prec.left(PREC.CALL, seq(
      field('name', $._type),
      field('arguments', $.argument_list),
    )),

    array_type: $ => prec.right(PREC.BIT_OR, seq(
      '[',
      optional(field('size', choice($.type_pattern, $._expression))),
      ']',
      field('element_type', $._type),
    )),

    tuple_type: $ => choice(
      seq('(', ')'),
      seq('(', $._type, ',', ')'),
      seq('(', $._type, repeat1(seq(optional(','), $._type)), optional(','), ')'),
    ),

    parenthesized_type: $ => seq('(', $._type, ')'),

    parenthesized_expression: $ => seq('(', $._expression, ')'),

    literal: $ => choice(
      $.number,
      $.string,
      $.raw_string,
      $.c_string,
      $.char,
      $.boolean,
    ),

    number: _ => token(choice(
      /0[xX][0-9a-fA-F][0-9a-fA-F_]*/,
      /0[bB][01][01_]*/,
      /0[oO][0-7][0-7_]*/,
      /[0-9][0-9_]*\.[0-9][0-9_]*([eE][+-]?[0-9][0-9_]*)?/,
      /[0-9][0-9_]*[eE][+-]?[0-9][0-9_]*/,
      /[0-9][0-9_]*/,
    )),

    string: _ => token(seq(
      '"',
      repeat(choice(
        seq('\\', choice(/u\{[0-9a-fA-F]+\}/, /x[0-9a-fA-F]+/, /[abfnrtv0\\'"?]/)),
        /[^"\\\r\n]/,
      )),
      '"',
    )),

    raw_string: _ => token(seq(
      '`',
      repeat(choice(
        seq('\\', '`'),
        /[^`]/,
      )),
      '`',
    )),

    c_string: _ => token(seq(
      'c"',
      repeat(choice(
        seq('\\', choice(/u\{[0-9a-fA-F]+\}/, /x[0-9a-fA-F]+/, /[abfnrtv0\\'"?]/)),
        /[^"\\\r\n]/,
      )),
      '"',
    )),

    char: _ => token(seq(
      "'",
      choice(
        seq('\\', choice(/u\{[0-9a-fA-F]+\}/, /x[0-9a-fA-F]+/, /[abfnrtv0\\'"?]/)),
        /[^'\\\r\n]/,
      ),
      "'",
    )),

    boolean: _ => choice('true', 'false'),

    identifier: _ => /[a-zA-Z_][a-zA-Z0-9_]*/,
  },
});
