# tree-sitter-abyss

[Tree-sitter](https://github.com/tree-sitter/tree-sitter) grammar for [Abyss](https://github.com/abysslang/abyss).

Built to match the current compiler syntax—verified against the entire Abyss compiler, stdlib, tools, and test suite with zero parse errors.

---

## Coverage

- Declarations and bindings: `::`, `:=`, `:`, `fn`, `&fn`, `extern` (headers, symbols, WASI imports, structs)
- Types: structs, nominal tuples `struct(...)`, enums, unions `A | B`, pointers, arrays, slices, generics, signature captures `T: type`, type-level `if` and `match`
- Expressions: contextual dots (`.member`, `.0.1`), initializers (`.()`, `.{}`, `.[]`), shorthand `.{ x }`, typed literals, destructuring (`:=`, `=`, `for`, `match`), ordinary calls such as `import("std")` and `info(T).size`
- Compile-time expressions, typed `for cmpt` loops over counts and struct or tuple fields and inferred generic results
- Control flow: braced and brace-free `if`/`else`, `while`/`else`, `for`/`in`/`else`, `match` (with binders and brace-free `else`), same-line `ret` and `break`, `cont`
- Literals and comments: decimal/hex/binary/octal/float, strings, raw strings, C strings, chars, `\u{...}` escapes, booleans, `--` line comments
- Editor queries: highlights, folds, indents, and text objects under `queries/`

---

## Build and Test

```sh
tree-sitter generate
tree-sitter test
make
```

`src/scanner.c` handles same-line return types and `ret`/`break` values with zero allocations.

---

## Helix

Add to `~/.config/helix/languages.toml`:

```toml
[[language]]
name = "abyss"
scope = "source.abyss"
injection-regex = "abyss"
file-types = ["a"]
comment-token = "--"
indent = { tab-width = 4, unit = "    " }
roots = []

[[grammar]]
name = "abyss"
source = { path = "/path/to/tree-sitter-abyss" }
```

Then run:

```sh
hx --grammar build
```

---

## License

[MIT](LICENSE)
