#!/usr/bin/env python3
"""Copies the tree to <dest> the way Vercel receives it: without the paths in .vercelignore (and without node_modules and .git).
Usage: python3 scripts/dev/deploy-source.py <dest>     (run from the root of the tree; release-check.sh builds from the copy)"""
import fnmatch, os, shutil, sys
dest = sys.argv[1]
pats = [l.strip() for l in open('.vercelignore') if l.strip() and not l.startswith('#')]
top = {p[1:].rstrip('/') for p in pats if p.startswith('/')} | {'node_modules', '.git'}
globs = [p for p in pats if not p.startswith('/')]
def skip(d, names):
    rel = os.path.relpath(d, '.')
    return [n for n in names if (rel == '.' and n in top) or any(fnmatch.fnmatch(n, g) for g in globs)]
shutil.copytree('.', dest, ignore=skip, symlinks=True, dirs_exist_ok=True)
