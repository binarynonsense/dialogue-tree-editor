# ADTE - Dialogue Tree Editor

A dialogue tree editor for games.

This is a tool made for myself to use in my game development projects. I'm releasing it as open source in case the tool itself or the source code is useful to others but I'll only be focusing on things I want or need it to do and making it work on my computers.
If someone suggests some feature that I think fits my goals for the tool and have time to implement it I may try, but no promises (same for bug fixes).

## Contents:

- [Current State](#current-state)
- [Design Decisions](#design-decisions)
- [Controls](#controls)
- [Development](#development)

## Current State

This is still a work in progress and it's not yet finished or ready for outside use.

## Design Decisions

I designed the editor to be the source of truth for dialogues in the game, the tree editor has no knowledge of the game's code or data and exports the necessary data for the game to adapt to it. The dialogues are built in the editor independently of anything else:

- Exporting a project will generate a series of files: a project blackboard file "project.board" and a ".dialogue" file and a ".loc" per dialogue. It's the game's task to implement the code needed to interpret them to be able to navigate a dialogue, do the corresponding node logic, manage the blackboard...
- Variable Ids and Action Ids are created and used in the editor (for a whole project or a particular dialogue) and it's the games's task to implement the needed bridge code for them to work (I've added some example bridge code from my Unity game to the examples folder).
- Text lines are written in full in the editor in the nodes that require them, in the reference language (English, for example), and will be exported to the dialogue .loc files containing an id and the corresponding full text for every text input in the dialogue's nodes, and that can be used to create localization files (a node will point to an id and that id can be used to retrive the localized text).

## Controls

- Left click on a node selects it (press shift to select multiple).
- Left click on empty space deselects all.
- Left click on empty space and drag creates a selection box, any node inside it will be selected.
- Left click on a node and drag moves it (and any other selected one).
- Right click and drag moves the canvas.
- Mouse wheel changes the zoom.
- Supr deletes the selected node/s.

## Development

Updating Neutralino, needed downloads:

- The binaries:
  - https://github.com/neutralinojs/neutralinojs/releases
- The neutralino.js file:
  - https://github.com/neutralinojs/neutralino.js/releases
