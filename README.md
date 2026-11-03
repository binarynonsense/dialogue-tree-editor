# ADTE - Dialogue Tree Editor

A dialogue tree editor for game development.

<img width="1000" height="294" alt="adte_banner_1" src="https://github.com/user-attachments/assets/44d0127b-165b-4490-88f3-2e001b8fb0f7" />

## Contents:

- [About](#about)
- [Current State](#current-state)
- [Design Decisions](#design-decisions)
- [Controls](#controls)
- [Development](#development)

## About

This is a tool I made and maintain for myself, to help me more easily create and organize dialogues for my game development projects. I'm releasing it as open source in case the tool itself or the source code is useful to others but I'll only be focusing on adding or improving the things I want or need it to do and making it work on my computers.

I'm making it with me as the target user, so no promises about adding feature suggestions or bug fixes. They may be great suggestions but I may not have the time to work on them or they may not align with my design or workflow (see below for more info about some of my design decissions). If I think something fits my goals for the tool and have time to implement it I may try but, as I say, my focus is making the tool I need within whatever time I can dedicate to designing and programming it.

## Current State

This is still a work in progress and it's not yet finished or ready for my use or outside use.

## Design Decisions

I designed the editor to be the source of truth for dialogues in the game, the tree editor has no knowledge of the game's code or data and exports the necessary data for the game to adapt to it. The dialogues are built in the editor independently of anything else:

- Exporting a project will generate a series of files: a project blackboard file "project.board" and a ".dialogue" file and a ".loc" per dialogue. It's the game's task to implement the code needed to interpret them to be able to navigate a dialogue, do the corresponding node logic, manage the blackboard...
- Variable Ids and Action Ids are created and used in the editor (for a whole project or a particular dialogue) and it's the game's task to implement the needed bridge code for them to work (I've added some example bridge code from my Unity game to the examples folder).
- Text lines are written in full in the editor in the nodes that require them, in the reference language (English, for example), and will be exported to the dialogue .loc files containing an id and the corresponding full text for every text input in the dialogue's nodes, and that can be used to create localization files (a node will point to an id and that id can be used to retrieve the localized text).

## Controls

- Left click on a node selects it (press shift to select multiple).
- Left click on empty space deselects all.
- Left click on empty space and drag creates a selection box, any node inside it will be selected.
- Left click on a node and drag moves it (and any other selected one).
- Left double-click on a line connection creates a point.
- Left double-click on an existing point deletes it.
- Mouse wheel click and drag or Left click + Spacebar and drag pans the canvas.
- Mouse wheel scroll changes the zoom.
- Supr deletes the selected node/s.

## Development

I'm programming the tool in javascript + html/css for quick development and it's built using Neutralino (I didn't want to use something as heavy as Electron for a simple tool like this and was interested in trying Neutralino and learning how to use it). The node rendering and handling is based on a library called drawflow.
