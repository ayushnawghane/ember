import { createAnimation, type AnimationBuilder } from '@ionic/react';

export const fastNavAnimation: AnimationBuilder = (baseEl: any, opts: any = {}) => {
  const enteringEl = opts.enteringEl;
  const leavingEl = opts.leavingEl;
  const isBack = opts.direction === 'back';

  const root = createAnimation()
    .addElement(baseEl)
    .duration(220)
    .easing('cubic-bezier(0.2, 0.8, 0.2, 1)');

  if (enteringEl) {
    const enter = createAnimation()
      .addElement(enteringEl)
      .fromTo('opacity', '0.98', '1')
      .fromTo(
        'transform',
        isBack ? 'translateX(-8px)' : 'translateX(10px)',
        'translateX(0px)'
      );
    root.addAnimation(enter);
  }

  if (leavingEl) {
    const leave = createAnimation()
      .addElement(leavingEl)
      .fromTo('opacity', '1', '0.99')
      .fromTo(
        'transform',
        'translateX(0px)',
        isBack ? 'translateX(8px)' : 'translateX(-10px)'
      );
    root.addAnimation(leave);
  }

  return root;
};
