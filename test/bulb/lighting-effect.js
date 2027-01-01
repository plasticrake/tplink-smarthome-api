const sinon = require('sinon');
const { processResponse } = require('../../src/utils');
const { expect } = require('../setup');

const RAINBOW = {
  custom: 1,
  id: 'CredenzaRainbowRoadxxxxxxxxxxxxx',
  name: 'RainbowRoad',
  brightness: 100,
  enable: 1,
  segments: [0],
  expansion_strategy: 1,
  type: 'sequence',
  duration: 0,
  transition: 2200,
  direction: 4,
  spread: 4,
  repeat_times: 0,
  sequence: [
    [0, 100, 100],
    [30, 100, 100],
    [60, 100, 100],
    [120, 90, 100],
    [180, 90, 95],
    [220, 90, 100],
    [270, 90, 100],
    [315, 90, 100],
  ],
};
const REDBULL = {
  custom: 1,
  id: 'CredenzaRedBullRacingxxxxxxxxxxx',
  name: 'RedBullRacing',
  brightness: 100,
  enable: 1,
  segments: [0],
  expansion_strategy: 1,
  type: 'sequence',
  duration: 0,
  transition: 2200,
  direction: 4,
  spread: 5,
  repeat_times: 0,
  sequence: [
    [229, 100, 45],
    [228, 98, 63],
    [224, 99, 85],
    [355, 100, 95],
    [4, 100, 100],
    [46, 100, 100],
    [4, 100, 92],
    [354, 99, 80],
    [229, 100, 54],
  ],
};

const service = 'smartlife.iot.lighting_effect';
const getFixture = {
  [service]: { get_lighting_effect: { ...RAINBOW, err_code: 0 } },
};
const setFixture = {
  [service]: { set_lighting_effect: { err_code: 0 } },
};

module.exports = function (ctx) {
  describe('LightingEffect', function () {
    let lightingEffect;
    let sendCommand;

    beforeEach(function () {
      lightingEffect = ctx.device.lightingEffect;
      sendCommand = sinon.stub(ctx.device, 'sendCommand');
    });

    afterEach(function () {
      sendCommand.restore();
    });

    describe('#getLightingEffect()', function () {
      it('should request and cache the current effect', async function () {
        const command = { [service]: { get_lighting_effect: {} } };
        sendCommand.resolves(processResponse(command, getFixture));

        const effect = await lightingEffect.getLightingEffect();
        expect(sendCommand.firstCall.args[0]).to.eql(command);
        expect(effect).to.eql({ ...RAINBOW, err_code: 0 });
        expect(lightingEffect.lightingEffect).to.eql(effect);
      });

      it('should resolve with only err_code when no effect is stored', async function () {
        // An empty effect slot comes back as a bare acknowledgement shape:
        // err_code and no effect fields. The library resolves with it and
        // caches it as-is rather than inventing an empty effect object.
        const command = { [service]: { get_lighting_effect: {} } };
        const emptyFixture = {
          [service]: { get_lighting_effect: { err_code: 0 } },
        };
        sendCommand.resolves(processResponse(command, emptyFixture));

        const effect = await lightingEffect.getLightingEffect();
        expect(effect).to.eql({ err_code: 0 });
        expect(lightingEffect.lightingEffect).to.eql({ err_code: 0 });
      });

      it('should propagate a send failure and leave the cache unchanged', async function () {
        sendCommand.rejects(new Error('device unreachable'));

        await expect(
          lightingEffect.getLightingEffect(),
        ).to.eventually.be.rejectedWith('device unreachable');
        expect(lightingEffect.lightingEffect).to.eql({});
      });
    });

    describe('#setLightingEffect()', function () {
      [RAINBOW, REDBULL].forEach((effect) => {
        it(`should send ${effect.name} and cache the acknowledgement`, async function () {
          const command = { [service]: { set_lighting_effect: effect } };
          sendCommand.resolves(processResponse(command, setFixture));

          expect(await lightingEffect.setLightingEffect(effect)).to.equal(true);
          expect(sendCommand.firstCall.args[0]).to.eql(command);
          expect(lightingEffect.lightingEffect).to.eql({ err_code: 0 });
        });
      });

      it('should send enable 0 when turning the effect off', async function () {
        const offEffect = { ...RAINBOW, enable: 0 };
        const command = { [service]: { set_lighting_effect: offEffect } };
        sendCommand.resolves(processResponse(command, setFixture));

        expect(await lightingEffect.setLightingEffect(offEffect)).to.equal(
          true,
        );
        expect(sendCommand.firstCall.args[0]).to.eql(command);
        expect(lightingEffect.lightingEffect).to.eql({ err_code: 0 });
      });

      it('should pass a malformed sequence through to the device unchanged', async function () {
        // The library does not validate sequence ranges locally; this pins
        // the pass-through behavior rather than inventing a local promise.
        const badEffect = { ...RAINBOW, sequence: [[999, -5, 100]] };
        const command = { [service]: { set_lighting_effect: badEffect } };
        sendCommand.resolves(processResponse(command, setFixture));

        expect(await lightingEffect.setLightingEffect(badEffect)).to.equal(
          true,
        );
        expect(sendCommand.firstCall.args[0]).to.eql(command);
      });

      it('should propagate a send failure and leave the cache unchanged', async function () {
        sendCommand
          .onFirstCall()
          .resolves(
            processResponse(
              { [service]: { get_lighting_effect: {} } },
              getFixture,
            ),
          );
        sendCommand.onSecondCall().rejects(new Error('device unreachable'));

        await lightingEffect.getLightingEffect();
        await expect(
          lightingEffect.setLightingEffect(RAINBOW),
        ).to.eventually.be.rejectedWith('device unreachable');
        expect(lightingEffect.lightingEffect).to.eql({
          ...RAINBOW,
          err_code: 0,
        });
      });

      it('should merge only the fields returned by the strip', async function () {
        sendCommand
          .onFirstCall()
          .resolves(getFixture[service].get_lighting_effect);
        sendCommand.onSecondCall().resolves({ brightness: 50, err_code: 0 });

        await lightingEffect.getLightingEffect();
        await lightingEffect.setLightingEffect({ brightness: 50, enable: 0 });
        expect(lightingEffect.lightingEffect).to.eql({
          ...RAINBOW,
          brightness: 50,
          err_code: 0,
        });
      });
    });
  });
};
