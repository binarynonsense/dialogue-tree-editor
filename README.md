# ADTE - Dialogue Tree Editor

A dialogue tree editor for game development.

<img width="1000" height="295" alt="adte_banne" src="https://github.com/user-attachments/assets/84a8b3de-31c4-4164-a5d9-35fe205c847e" />

## Contents:

- [About](#about)
- [Features](#features)
- [Design Decisions](#design-decisions)
- [Controls](#controls)
- [Development](#development)
- [Screenshots](#screenshots)

## About

This is a tool I decided to make (design and programming) for myself, to help me more easily create and organize dialogues (and maybe other type of trees) for my game development projects. I designed it with me as the target user but I'm releasing it as open source in case the tool itself or the source code is useful to others.

I'll mostly be focusing on adding or improving the things I want or need it to do and making it work on my computers, so no promises about adding feature suggestions or bug fixes. I may not have the time to work on them or they may not align with my design or workflow (see below for more info about some of my design decisions). If I think something fits my goals and have time to implement it I may try but, as I say, my main focus is making the tool I need within whatever time I can dedicate to it.

That said, I think/hope it could be helpful to other people if they happen to have similar needs, so I'm trying to make it as polished, versatile and easy to use as I can within the parameters I set for it.

## Features

- Create projects to organize dialogues trees.
- Create dialogue trees in a project using nodes and connections.
- Dialogue nodes: Show Text, Branch (Condition), Branch (Value), Show Choices, Choice Condition, Choice Text, Set Variable, Execute Action, Anchor and Go To Anchor
- Other nodes: Tree Label (to add purely visual labels to the tree to help organize it) and Custom Node (could be used to make other type of trees or add new ones to dialogues)
- Manage blackboards to define project and dialogue variables, actions, character names and anchor names you can reference by ID in the tree nodes.
- Export projects (project blackboard and dialogues) to json files a game can use to recreate and navigate the dialogue trees and for localization.
- Horizontal and vertical tree orientations
- Customizable connection line styles (Bézier, 90° stepped, straight, and smart straight) with optional directional arrows
- Save a dialogue tree as an image file.
- ...

## Design Decisions

The editor should be simple to use and, at the very least, be able to handle small/medium size dialogues and have enough node types to represent basic dialogue flows. For more advanced uses there are already other dialogue tools out there that are more complex but also more capable and battle-tested (I just wanted something easier and simpler fitted to my needs).

The editor is the source of truth for dialogues in the game, it has no knowledge of the game's code or data and exports the necessary data for the game to adapt to it. The dialogues are built in the editor independently of anything else:

- Exporting a project will generate a series of files: a project blackboard file "project.board" and ".dialogue" and ".loc" files for each dialogue. It's the game's task to implement the code needed to interpret them to be able to navigate a dialogue, do the corresponding node logic, manage the blackboards (project's and dialogues' ones)...
- Variable IDs, Action IDs... are created and used in the editor (for a whole project or a particular dialogue) and it's the game's task to implement the needed bridge code for them to work (I've added some example code to the examples folder).
- Text lines are written in full in the editor in the nodes that require them, in the reference language (English, for example), and will be exported to the dialogue ".loc" files containing an ID and the corresponding full text for every text input in the dialogue's nodes. That can then be used to create localization files (in the exported data, a node will point to an ID and that ID can be used to retrieve the localized text).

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
- ...

## Development

I'm programming the tool in javascript + html/css for quick development and it's built using Neutralino (I didn't want to use something as heavy as Electron for a simple tool like this so I thought it was a good opportunity to try Neutralino and learn how to use it).

Also, I didn't want to depend on npm/neu to work with Neutralino and build the resulting program so I made custom scripts to run the unpacked version while developing and build a neu package for releases, they are in the tools folder.

## Screenshots

<table align="center">  
  <tr>
    <td><img width="1266" height="693" src="https://github.com/user-attachments/assets/86355cdf-df65-4f4e-90a7-9b41d622995d" /></td> 
    <td><img width="1266" height="693" src="https://github.com/user-attachments/assets/c95551a0-3f67-405d-949d-30f73f6c84ca" /></td>
  </tr>
  <tr>
    <td><img width="1266" height="693" src="https://github.com/user-attachments/assets/73dfa927-ea2e-4cb6-902d-3c48bf6c23ed" /></td> 
    <td><img width="1266" height="693" src="https://github.com/user-attachments/assets/2a319e00-49f8-48e0-babe-64512f94dc48" /></td>       
  </tr>
  <tr>
    <td><img width="1266" height="693" src="https://github.com/user-attachments/assets/16608dc6-2647-4e8b-9590-d4b77c87d9da" /></td> 
    <td><img width="1266" height="693" src="https://github.com/user-attachments/assets/72795551-f02e-4a55-9e85-56a1ac598b44" /></td>       
  </tr>
  <tr>
    <td><img width="1266" height="693" src="https://github.com/user-attachments/assets/2de7f6ff-c384-4aef-b988-30b9b69b1263" /></td>       
  </tr>
</table>
