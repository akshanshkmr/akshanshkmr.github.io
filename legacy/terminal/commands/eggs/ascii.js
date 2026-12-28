export default {
     name: 'init',
     description: 'redraw the boot screen',
     run: (_args, { clearScroll, scroll, renderInitial }) => {
          clearScroll(scroll);
          renderInitial(scroll);
     },
};
