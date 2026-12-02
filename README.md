# ADTE - Dialogue Tree Editor

A dialogue tree editor for game development.

<img width="1000" height="295" alt="banner" src="https://github.com/user-attachments/assets/746603fa-64a2-4e34-8791-d29b4cebb841" />

## Contents:

- [About](#about)
- [Features](#features)
- [Design Decisions](#design-decisions)
- [Controls](#controls)
- [Development](#development)
- [Downloads](#downloads)
- [Screenshots](#screenshots)

## About

This is a tool I decided to design and program for myself, to help me more easily create and organize dialogues (and maybe other types of trees) for my game development projects. I designed it with me as the target user but I'm releasing and open-sourcing it in case the tool or source code could be helpful to others.

I'll mostly be focusing on adding or improving the things I want or need it to do and making it work on my computers, so no promises about adding feature suggestions or bug fixes. I may not have the time to work on them or they may not align with my design or workflow (see below for more info about some of my design decisions). If I think something fits my goals and have time to implement it I may try but, as I say, my main focus is making the tool I need within whatever time I can dedicate to it.

That said, I think/hope it could be helpful to other people if they happen to have similar needs, so I'm trying to make it as polished, versatile and easy to use as I can within the parameters I set for it.

## Features

- Windows & Linux versions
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

## Downloads:

- [Windows](https://github.com/binarynonsense/dialogue-tree-editor/releases/latest/download/ADTE_Windows.zip)
- [Linux](https://github.com/binarynonsense/dialogue-tree-editor/releases/latest/download/ADTE_Linux.zip)

Also available on:
- [itch.io](https://binarynonsense.itch.io/dialogue-tree-editor)

## Screenshots

<table align="center">  
  <tr>
    <td><img width="1264" height="661" alt="1" src="https://github.com/user-attachments/assets/126f3c5b-09ff-441a-9a13-377620e11296" /></td> 
    <td><img width="1264" height="661" alt="2" src="https://github.com/user-attachments/assets/0a46a759-b780-4d83-a4e1-1deebe59a87d" /></td>
  </tr>
  <tr>
    <td><img width="1264" height="661" alt="3" src="https://github.com/user-attachments/assets/2a1929c0-262e-45cd-9244-eaee929a7958" /></td> 
    <td><img width="1264" height="661" alt="4" src="https://github.com/user-attachments/assets/7cbd427c-4286-4d87-b710-16366302d8c6" /></td>    
  </tr>
  <tr>
   <td><img width="1264" height="661" alt="5" src="https://github.com/user-attachments/assets/66259f51-2108-45cf-b51a-d8602f47b38b" /></td> 
    <td><img width="1264" height="661" alt="6" src="https://github.com/user-attachments/assets/36119b6d-d0d8-416b-b2e4-a2b50cbb1172" /></td>       
  </tr>
  <tr>
    <td><img width="1264" height="661" alt="7" src="https://github.com/user-attachments/assets/f8016aaa-2685-45e7-9d2f-c02e65b7469c" /></td>    
  </tr>
</table>
