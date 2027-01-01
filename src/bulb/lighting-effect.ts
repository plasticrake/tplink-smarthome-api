import type { SendOptions } from '../client';
import { extractResponse, hasErrCode, isObjectLike } from '../utils';
import type Bulb from './index';

export interface LightingEffectState {
  /** 1 for a custom effect, 0 for a preset. */
  custom?: 0 | 1;
  /** 32-character effect identifier. */
  id?: string;
  /** Effect name. */
  name?: string;
  /** Brightness (0-100). */
  brightness?: number;
  /** 1 to enable the effect, 0 to disable it. */
  enable?: 0 | 1;
  /** Light strip segments for the effect. */
  segments?: number[];
  /** Strategy for expanding the effect across segments. */
  expansion_strategy?: number;
  /** Effect type, e.g. `sequence`. */
  type?: string;
  /** Effect duration. */
  duration?: number;
  /** Transition time in milliseconds. */
  transition?: number;
  /** Direction of motion along the strip. */
  direction?: number;
  /** Spread of the effect along the strip. */
  spread?: number;
  /** Number of repetitions. */
  repeat_times?: number;
  /** Colors as [hue (0-360), saturation (0-100), value (0-100)]. */
  sequence?: Array<[number, number, number]>;
}

export type LightingEffectResponse = LightingEffectState & {
  err_code: number;
};

export function isLightingEffectState(
  candidate: unknown,
): candidate is LightingEffectState {
  return isObjectLike(candidate);
}

export function isLightingEffectResponse(
  candidate: unknown,
): candidate is LightingEffectResponse {
  return isLightingEffectState(candidate) && hasErrCode(candidate);
}

/**
 * Light strips such as the KL430 provide `smartlife.iot.lighting_effect`.
 * Other bulbs do not implement this service and return a device error.
 */
export default class LightingEffect {
  #lightingEffect: LightingEffectState = {};

  constructor(
    private readonly device: Bulb,
    private readonly apiModuleName: string,
  ) {}

  /** Returns the cached effect, including any fields returned by the last set. */
  get lightingEffect(): LightingEffectState {
    return this.#lightingEffect;
  }

  /**
   * Requests the current effect with `lighting_effect.get_lighting_effect`.
   * @throws {@link ResponseError}
   */
  async getLightingEffect(
    sendOptions?: SendOptions,
  ): Promise<LightingEffectState> {
    this.#lightingEffect = extractResponse<LightingEffectResponse>(
      await this.device.sendCommand(
        { [this.apiModuleName]: { get_lighting_effect: {} } },
        undefined,
        sendOptions,
      ),
      '',
      isLightingEffectResponse,
    );

    return this.lightingEffect;
  }

  /**
   * Sets the light strip effect with `lighting_effect.set_lighting_effect`.
   * @throws {@link ResponseError}
   */
  async setLightingEffect(
    effect: LightingEffectState,
    sendOptions?: SendOptions,
  ): Promise<true> {
    const response = extractResponse<LightingEffectResponse>(
      await this.device.sendCommand(
        { [this.apiModuleName]: { set_lighting_effect: effect } },
        undefined,
        sendOptions,
      ),
      '',
      isLightingEffectResponse,
    );

    this.#lightingEffect = { ...this.lightingEffect, ...response };

    return true;
  }
}
