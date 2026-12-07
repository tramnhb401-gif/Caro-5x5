import { evaluateInArena } from './arena';
import { trainFromReplayBuffer } from './offline-replay';
import { RlCaroAgent } from './rl-agent';

describe('RL Arena & Offline Replay', () => {
  it('evaluates challenger vs incumbent in Arena and returns valid stats', () => {
    const challenger = new RlCaroAgent();
    const incumbent = new RlCaroAgent();
    const res = evaluateInArena(challenger, incumbent, 4, 0.3);

    expect(res.games).toBe(4);
    expect(res.challengerWins + res.incumbentWins + res.draws).toBe(4);
    expect(res.winRate).toBeGreaterThanOrEqual(0);
    expect(res.winRate).toBeLessThanOrEqual(1);
  });

  it('trains weights from offline match history replay buffer', () => {
    const agent = new RlCaroAgent();
    const before = [...agent.weights];

    const trained = trainFromReplayBuffer(agent, [
      {
        winner: 'X',
        moves: [112, 113, 127, 128, 142, 143, 157, 158, 172],
      },
    ]);

    expect(trained).toBe(1);
    expect(agent.episodesTrained).toBe(1);
    expect(agent.weights).not.toEqual(before);
  });
});
