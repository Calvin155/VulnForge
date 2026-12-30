# Server-side template injection (SSTI)

## The bug
User input is rendered **as a template**, not just inserted into one:

```python
render_template_string("Hello " + user_input)   # vulnerable
```

The template engine evaluates expressions in your input server-side.

## Detect
Send a math expression in the engine's syntax and see if it is computed:

```
{{ 7*7 }}      ->  49    (Jinja2 / Twig)
${7*7}         ->  49    (Java / Freemarker)
```

If `49` comes back, you have SSTI.

## Jinja2 to code execution
From any object you can walk Python's object graph to reach `os`:

```
{{ cycler.__init__.__globals__.__builtins__.__import__('os').system('id') }}
```

## Defeating a block-list filter
Many apps block words like `__`, `import`, `popen`, `config`, `self`. The filter checks the
**literal text** of your payload, so encode the forbidden characters and the words never appear:

- Build attribute names from hex escapes so no literal `__` is present:
  `|attr('\x5f\x5fclass\x5f\x5f')` is `.__class__` with no `__` in the source text.
- Use `attr()` and `|attr('get')(...)` instead of `.` and `[...]`.
- Prefer `os.system` over `popen` if `popen` is filtered.

A fully-encoded payload can reach `__import__('os').system(...)` without any blocked word appearing
in the request. `system()` returns an exit code, not output — so use it to launch a **reverse shell**.

**Cipherline** has exactly this kind of filter to bypass.
