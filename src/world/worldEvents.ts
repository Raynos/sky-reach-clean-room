/** Events emitted by the world / view layer. */
export {};

declare module '../core/events' {
  interface GameEvents {
    /** Player opened a conversation with an NPC. */
    npcTalked: { npcId: string };
    /** Player entered a named location's radius (fires once per entry). */
    locationReached: { id: string };
    /** Player used an interactable (shrine, bell, chest, lever…). */
    interacted: { id: string };
    /** A scripted world beat happened. `count` defaults to 1. */
    questFlag: { flag: string; count?: number };
    /** A scripted encounter (raid, boarding wave, dungeon gallery) was cleared. */
    encounterCleared: { id: string };
    /** Player touched the cloud sea. */
    playerFell: {};
    /** Player was placed back at a wind shrine. */
    playerRespawned: {};
  }
}
