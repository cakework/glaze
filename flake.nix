{
  description = "@cakeworkco/glaze — Lit web component design system, tokens, bundle, and catalog";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";
  };

  outputs =
    { nixpkgs, ... }:
    let
      systems = [
        "aarch64-darwin"
        "x86_64-darwin"
        "x86_64-linux"
        "aarch64-linux"
      ];
      forAllSystems = f: nixpkgs.lib.genAttrs systems (system: f nixpkgs.legacyPackages.${system});

      mkProject =
        pkgs:
        let
          inherit (pkgs) lib;
          fs = lib.fileset;

          pname = "glaze";
          version = (builtins.fromJSON (builtins.readFile ./package.json)).version;

          pnpmDepsSrc = fs.toSource {
            root = ./.;
            fileset = fs.unions [
              ./package.json
              ./pnpm-lock.yaml
              ./pnpm-workspace.yaml
            ];
          };

          src = fs.toSource {
            root = ./.;
            fileset = fs.unions [
              ./package.json
              ./pnpm-lock.yaml
              ./pnpm-workspace.yaml
              ./tsconfig.json
              ./tsconfig.build.json
              ./biome.json
              ./vitest.config.ts
              ./vite.config.ts
              ./vite.bundle.config.ts
              ./vite.catalog.config.ts
              ./custom-elements-manifest.config.mjs
              ./LICENSE
              ./README.md
              ./scripts
              ./src
              ./docs/index.html
              ./docs/main.ts
              ./docs/styles.css
              ./docs/examples.css
              ./docs/router.ts
              ./docs/data
              ./docs/demos
              ./docs/pages
              ./tests
            ];
          };

          pnpmDeps = pkgs.fetchPnpmDeps {
            inherit pname version;
            src = pnpmDepsSrc;
            pnpm = pkgs.pnpm;
            fetcherVersion = 5;
            hash = "sha256-gghCtpMejdNDYBL3dny227WqG4vCsf/XSOzHpKzJ+Mw=";
          };

          defaultPkg = pkgs.stdenvNoCC.mkDerivation {
            inherit
              pname
              version
              src
              pnpmDeps
              ;

            nativeBuildInputs = [
              pkgs.nodejs_22
              pkgs.pnpm
              pkgs.pnpmConfigHook
            ];

            buildPhase = ''
              runHook preBuild
              pnpm build
              runHook postBuild
            '';

            installPhase = ''
              runHook preInstall
              mkdir -p "$out"
              cp package.json README.md LICENSE custom-elements.json "$out/"
              cp -r dist bundle "$out/"
              runHook postInstall
            '';
          };

          assetsPkg = pkgs.stdenvNoCC.mkDerivation {
            pname = "${pname}-assets";
            inherit version;
            src = defaultPkg;

            dontConfigure = true;
            dontBuild = true;

            installPhase = ''
              runHook preInstall
              mkdir -p "$out"
              cp -r bundle/. "$out/"
              cp dist/base.css "$out/base.css"
              runHook postInstall
            '';
          };

          tarballPkg = pkgs.stdenvNoCC.mkDerivation {
            pname = "${pname}-tarball";
            inherit version;
            src = defaultPkg;

            nativeBuildInputs = [
              pkgs.nodejs_22
              pkgs.pnpm
              pkgs.writableTmpDirAsHomeHook
            ];

            dontConfigure = true;
            dontBuild = true;

            installPhase = ''
              runHook preInstall
              mkdir -p "$out"
              export pnpm_config_pm_on_fail=ignore
              export pnpm_config_update_notifier=false
              pnpm pack --pack-destination "$out"
              runHook postInstall
            '';
          };

          catalogPkg = pkgs.stdenvNoCC.mkDerivation {
            pname = "${pname}-catalog";
            inherit
              version
              src
              pnpmDeps
              ;

            nativeBuildInputs = [
              pkgs.nodejs_22
              pkgs.pnpm
              pkgs.pnpmConfigHook
            ];

            buildPhase = ''
              runHook preBuild
              pnpm build:catalog
              runHook postBuild
            '';

            installPhase = ''
              runHook preInstall
              mkdir -p "$out"
              cp -r dist-catalog/. "$out/"
              runHook postInstall
            '';
          };
        in
        {
          packages = {
            default = defaultPkg;
            assets = assetsPkg;
            tarball = tarballPkg;
            catalog = catalogPkg;
          };

          checks = {
            format = pkgs.stdenvNoCC.mkDerivation {
              name = "${pname}-format";
              inherit src;

              nativeBuildInputs = [ pkgs.biome ];

              dontConfigure = true;

              buildPhase = ''
                runHook preBuild
                biome check .
                runHook postBuild
              '';

              installPhase = ''
                mkdir -p "$out"
              '';
            };

            typecheck = pkgs.stdenvNoCC.mkDerivation {
              name = "${pname}-typecheck";
              inherit src pnpmDeps;

              nativeBuildInputs = [
                pkgs.nodejs_22
                pkgs.pnpm
                pkgs.pnpmConfigHook
              ];

              buildPhase = ''
                runHook preBuild
                pnpm typecheck
                runHook postBuild
              '';

              installPhase = ''
                mkdir -p "$out"
              '';
            };

            test = pkgs.stdenvNoCC.mkDerivation {
              name = "${pname}-test";
              inherit src pnpmDeps;

              nativeBuildInputs = [
                pkgs.nodejs_22
                pkgs.pnpm
                pkgs.pnpmConfigHook
              ];

              buildPhase = ''
                runHook preBuild
                pnpm test
                runHook postBuild
              '';

              installPhase = ''
                mkdir -p "$out"
              '';
            };
          };
        };
    in
    {
      packages = forAllSystems (pkgs: (mkProject pkgs).packages);
      checks = forAllSystems (pkgs: (mkProject pkgs).checks);

      devShells = forAllSystems (pkgs: {
        default = pkgs.mkShellNoCC {
          packages = [
            pkgs.nodejs_22
            pkgs.pnpm
            pkgs.biome
          ];
        };
      });
    };
}
