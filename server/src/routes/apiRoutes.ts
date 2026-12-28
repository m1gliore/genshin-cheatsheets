import { Router } from 'express';
import * as apiController from '../controllers/apiController';

const router = Router();

// Персонажи
router.get('/characters', apiController.getAllCharacters);
router.get('/characters/:id', apiController.getCharacter);

// Артефакты и Оружие
router.get('/artifacts', apiController.getAllArtifacts);
router.get('/weapons', apiController.getAllWeapons);

export default router;
