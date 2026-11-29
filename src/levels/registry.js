const LevelRegistry = (() => {
  const STAGES = [springStage, summerStage, autumnStage, winterStage, millenniumStage, workshopStage]
    .filter(stage => !stage.devOnly || BUILD.developerMode)
    .map((stage, id) => ({
      ...stage, id,
      buildInitial: () => BoardLayout.create(stage.board),
      buildTarget: () => stage.target ? BoardLayout.create(stage.target) : null
    }));

  return { STAGES, find: key => STAGES.find(stage => stage.key === key) };
})();
