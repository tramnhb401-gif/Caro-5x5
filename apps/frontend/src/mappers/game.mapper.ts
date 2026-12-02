import { AiMoveRequest } from '../types/game.type';
import { AiMoveRequestDto, AiMoveResponseDto } from '../types/game.dto';

export function mapAiMoveRequestToDto(req: AiMoveRequest): AiMoveRequestDto {
  return {
    board: req.board,
    ai_player: req.aiPlayer,
    difficulty: req.difficulty,
  };
}

export function mapAiMoveResponseDtoToIndex(
  dto: AiMoveResponseDto,
): number | null {
  const moveIndex = dto.move_index;
  if (moveIndex === null) return null;
  if (!Number.isInteger(moveIndex) || moveIndex < 0 || moveIndex >= 25) {
    throw new Error('API AI trả về chỉ số ô không hợp lệ.');
  }
  return moveIndex;
}
