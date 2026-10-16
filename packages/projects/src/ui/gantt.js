// Vue Gantt de projects (DECISIONS.md D-030). Contrat avec client.js :
//
//   window.ProjectsGantt.mount(container, {
//     t(key, vars),                 // traductions (client.js)
//     canEdit,                      // false pour un lecteur
//     onUpdate(id, patch),          // { start, end, progress } -> Promise
//     onMove(id, parentId, order),  // -> Promise
//     onOpen(id),                   // ouvre le détail de la carte
//     onCreate(parentId)            // nouvelle tâche au planning sous parentId ('' = racine)
//   });
//   window.ProjectsGantt.render(board);   // board = résultat de api_getBoard
//   window.ProjectsGantt.unmount();
//
// Ne montre que les tâches « Au planning » ; un parent tient ses dates et
// son avancement de ses enfants au planning (board.rollups).
window.ProjectsGantt = {
  mount: function (container) { container.textContent = 'Gantt : en construction.'; },
  render: function () {},
  unmount: function () {}
};
