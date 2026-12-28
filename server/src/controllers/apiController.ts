import type { Request, Response } from 'express';
import * as dataService from '../services/dataService';

// Список персонажей намеренно не содержит блок gameplay:
// он загружается отдельным запросом GET /api/characters/:id при выборе персонажа.
export const getAllCharacters = (_req: Request, res: Response): void => {
  res.json(dataService.getCharacterSummaries());
};

export const getCharacter = (req: Request, res: Response): void => {
  const rawId = req.params.id;
  const id = Array.isArray(rawId) ? rawId[0] : rawId;
  const character = id ? dataService.getCharacterById(id) : undefined;
  if (!character) {
    res.status(404).json({ message: 'Персонаж не найден' });
    return;
  }
  res.json(character);
};

export const getAllArtifacts = (_req: Request, res: Response): void => {
  res.json(dataService.getArtifacts());
};

export const getAllWeapons = (_req: Request, res: Response): void => {
  res.json(dataService.getWeapons());
};
