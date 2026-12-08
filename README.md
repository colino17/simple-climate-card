# Simple Climate Card
A custom card for [Home Assistant](https://www.home-assistant.io/) to control multiple simple climate and fan devices.

## How to Install
1. Open the "Marketplace" from Home Assistant Settings.
2. Choose the "Add from link" option in the top right and add "https://github.com/colino17/simple-climate-card"
3. Install the newly added card in the same manner as any other Marketplace item.

## How to Configure
All settings can be configured via the UI, or via YAML. An example of the latter is below:

```yaml
type: custom:simple-climate-card
# TITLE IS OPTIONAL
title: Climate
# CHOOSE EITHER "bright" (DEFAULT) OR "soft" THEMING FOR PILLS
pill_style: bright
# PROVIDE SIMPLE CLIMATE ENTITIES OR FANS
entities:
  - entity: climate.master_bathroom_heat
    name: Master Bathroom
  - entity: climate.spare_bedroom_heat
    name: Spare Bedroom
  - entity: climate.master_bedroom_heat
    name: Master Bedroom
  - entity: fan.master_bedroom
    name: Master Bedroom Fan
```

## Screenshots
<img width="551" height="323" alt="Screenshot_2026-12-07_22-19-56" src="https://github.com/user-attachments/assets/54016fc4-514d-419b-a414-5ac7d9470c78" />


## Disclosure
Claude was heavily used to assist the development of the subject code.
