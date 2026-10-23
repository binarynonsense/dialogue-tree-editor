# ADTE - Dialogue Tree Editor

A dialogue tree editor for games.

This is a tool made for myself to use in my game development projects. I'm releasing it as open source in case the tool itself or the source is useful to others but, as long as it works for me, I'm not going to go out of my way to fix or change anything. If someone suggest something and I think it fits my goals for the tool, have time to implement it and know how I may try, but no promises.

## Current State

This is still a work in progress and it's not yet finished or ready for outside use.

## Design Decisions

I designed the editor to be the source of truth for dialogues in the game, the tree editor has no knowledge of the game's engine and exports the necessary data for the engine to adapt to it. The dialogues are built in the editor independently of anything else:

- Exporting a project will generate a series of files: a project blackboard file "project.board" and a ".dialogue" file and a ".loc" per dialogue. It's the engine's task to implement the code needed to interpret them to be able to navigate a dialogue, do the corresponding node logic, manage the blackboard...
- Variable Ids and Action Ids are created and used in the editor (for a whole project or a particular dialogue) and it's the engine's task to implement the needed bridge code for them to work (I've added some example bridge code from my Unity game to the examples folder).
- Text lines are written in full (in English if that's the main language for the project) in the editor as they will be seen by the player and will be exported to the dialogue .loc files containing a hash and the full text for each entry, and that can be used to create localization files (a node will point to a hash and that hash can be used to retrive the localized text).

## Development: Updating Neutralino

Needed downloads:

- The binaries:
  - https://github.com/neutralinojs/neutralinojs/releases
- The neutralino.js file:
  - https://github.com/neutralinojs/neutralino.js/releases
