#!/usr/bin/env bash
# Step-by-step publish helper
set -e

cd ../../;

read -p "Run linter (y/n)? " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]
then
    if npm run lint ; then
        echo "Lint OK"
    else
        echo "Lint step failed"
        exit 1
    fi
fi

read -p "Run tests (y/n)? " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]
then
    if npm run test ; then
        echo "Tests OK"
    else
        echo "Tests failed"
        exit 1
    fi
fi

CURRENT_VERSION=$(node -p "require('./package.json').version")
read -p "Version is $CURRENT_VERSION. Bump it: (s)kip, (p)atch, m(i)nor or m(a)jor? " -n 1 -r
echo
if [[ $REPLY =~ ^[Pp]$ ]]
then
    npm version patch --no-git-tag-version;
elif [[ $REPLY =~ ^[Ii]$ ]]
then
    npm version minor --no-git-tag-version;
elif [[ $REPLY =~ ^[Aa]$ ]]
then
    npm version major --no-git-tag-version;
else
    echo "Version left at $CURRENT_VERSION"
fi

read -p "Do a publish dry-run (y/n)? " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]
then
    npm publish --dry-run;
fi

read -p "⚠️ Publish on NPM (y/n)? " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]
then
    npm publish --access public;
fi
