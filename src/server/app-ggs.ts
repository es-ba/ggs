"use strict";

import * as dmencu from "./types-ggs";
import {Context, TableContext, Request, OptsClientPage, TableDefinition, MenuInfoBase } from "./types-ggs";
import {defConfig} from "./def-config"
import {procedures} from "./procedures-ggs"
import {tem_blaise} from  "./table-tem_blaise";

import { viviendas           } from './table-viviendas';
import { visitas             } from './table-visitas';
import { hogares             } from './table-hogares';
import { visitas_web         } from './table-visitas_web';
import { visitas_tel         } from './table-visitas_tel';
import { visitas_pres        } from './table-visitas_pres';
import { personas            } from './table-personas';
import { visitas_sup         } from './table-visitas_sup';
import { hogares_sup         } from './table-hogares_sup';
import { personas_sup        } from './table-personas_sup';
import { rea_sin_blaise      } from './table-rea_sin_blaise';
import { backups, getProcesamientoFields             } from './table-backups';
import { lotes               } from './table-lotes';
import { match_id            } from './table-match_id';

const APP_DM_VERSION="#26-11-06";

export type Constructor<T> = new(...args: any[]) => T;
export function emergeAppGgs<T extends Constructor<dmencu.AppAppDmEncuType>>(Base:T){
  return class AppGgs extends Base{
    constructor(...args:any[]){ 
        super(args);
    }
    
    configStaticConfig(){
        super.configStaticConfig();
        this.setStaticConfig(defConfig);
    }

    async getProcedures(){
        var parentProc = await super.getProcedures()
        return parentProc.concat(procedures);
    }

    clientIncludes(req:Request, hideBEPlusInclusions:OptsClientPage){
        return super.clientIncludes(req, hideBEPlusInclusions).concat([
            { type: 'js', src: 'my-bypass-formulario.js' },
            { type: 'js', src: 'my-render-formulario.js' },
        ])
    }
    async createResourcesForCacheJson(){
        var be = this;
        var jsonResult = await super.createResourcesForCacheJson();
        jsonResult.version = APP_DM_VERSION;
        jsonResult.appName = 'ggs';
        jsonResult.cache=jsonResult.cache.concat([
            "my-render-formulario.js",
            'my-bypass-formulario.js'
        ])
        return jsonResult
    }
    getColorsJson(sufijo:'_test'|'_capa'|''){
        let miSufijo: '_prod'|'_test'|'_capa' = sufijo || '_prod';
        let coloresEntornos = {
            "_prod":"#067DB5",
            "_test":"#C47208",
            "_capa":"#880996",
        }
        return {
            "start_url": "../campo",
            "display": "standalone",
            "theme_color": "#3F51B5",
            "background_color": coloresEntornos[miSufijo]
        }
    }

    getMenuAsignacion(context:Context){
        let menuAsignacion = super.getMenuAsignacion(context);
        menuAsignacion.menuContent = menuAsignacion.menuContent.filter((item:MenuInfoBase) => !['ingresador'].includes(item.name))
        return menuAsignacion;
    }
    getMenuRecepcion(context:Context){
        let menuRecepcion = super.getMenuRecepcion(context);
        menuRecepcion.menuContent = menuRecepcion.menuContent.filter((item:MenuInfoBase) => !['ingresador'].includes(item.name))
        return menuRecepcion;
    }
    
    getMenuControles(_context:Context){
        let menuControles:MenuInfoBase[] = []//super.getMenuControles(context);
        menuControles.push({menuType:'proc', name:'encuestas_procesamiento_pasar', label: 'pasar encuestas a procesamiento'})
        menuControles.push({menuType:'table', name:'resumen', table:'control_resumen', selectedByDefault:true})
        menuControles.push({menuType:'table', name:'grilla_rea_sin_blaise', label:'rea sin blaise'})
        return menuControles;
    }

    getMenuConfigurar(context: Context): MenuInfoBase[] {
        const menuConfigurar = super.getMenuConfigurar(context);
        const menuMuestra = menuConfigurar.find(item => item.name === 'muestra');
        if (menuMuestra && 'menuContent' in menuMuestra && Array.isArray(menuMuestra.menuContent)) {
            const indexTem = menuMuestra.menuContent.findIndex(item => item.name === 'tem');
            const nuevoItem: MenuInfoBase = {
                menuType: 'table',
                name: 'tem_blaise',
                table: 'tem_blaise',
                label: 'TEM Blaise'
            };

            if (indexTem !== -1) {
                menuMuestra.menuContent.splice(indexTem + 1, 0, nuevoItem);
            } else {
                menuMuestra.menuContent.unshift(nuevoItem);
            }
        }

        return menuConfigurar;
    }

    // el getMenu() sin argumentos que declara operativos exige menuType de una unión cerrada; los menús de ggs usan menuType abiertos (como dmencu)
    // @ts-expect-error
    getMenu(context?:Context):{menu:MenuInfoBase[]}{
        if(this.config.server.policy == 'backups'){
            let menu: MenuInfoBase[] = [];
            menu.push({ menuType: "table", name: "lotes" });
            menu.push({ menuType: "table", name: "backups" });
            menu.push({ menuType: "table", name: "match_id", label: 'consistencias blaise'});
            menu.push({ menuType: "menu", name: "config", label: "configurar",
                menuContent: [ { menuType: "table", name: "usuarios" }, ],
            });
            return {menu}
        }else{
            return super.getMenu(context);
        }
    }

    prepareGetTables(){
        var be=this;
        super.prepareGetTables();
        this.getTableDefinition={
            ...this.getTableDefinition,
            tem_blaise,
            backups,
            lotes,
            match_id,
            viviendas,
            visitas,
            hogares,
            personas,
            visitas_sup,
            hogares_sup,
            visitas_web,
            visitas_tel,
            visitas_pres,
            personas_sup,
            grilla_rea_sin_blaise: rea_sin_blaise,
        }
        // delete(this.getTableDefinition.personas);
        // delete(this.getTableDefinition.personas_sup);
        // delete(this.getTableDefinition.hogares);
        // delete(this.getTableDefinition.hogares_sup);
        // delete(this.getTableDefinition.visitas);
        be.appendToTableDefinition('grilla_hoja_ruta',function(tableDef:TableDefinition, _context?:TableContext){
            tableDef.hiddenColumns=tableDef.hiddenColumns?.filter(element => 
                !['seleccionado_ant','cita'].includes(element)
            );
            tableDef.fields.splice(2, 0, 
                {name :'idblaise'                , typeName: 'text'   , editable: false, inTable: false },
                {name :'sensibilizado'           , typeName: 'boolean', editable: true,  table:"tem", inTable: false },
            );
            // console.log('camposhidden', tableDef.hiddenColumns )
            tableDef.fields.find((field)=>field.name=='semana')!.visible=true;
            tableDef.sql!.from = `(select tb.idblaise, aux.*
                from (${tableDef.sql!.from}) aux 
                left join tem_blaise tb on tb.operativo=aux.operativo and tb.enc=aux.enc
            )`;
        });
        be.appendToTableDefinition('tem',function(tableDef:TableDefinition, _context?:dmencu.TableContext){
            tableDef.hiddenColumns=tableDef.hiddenColumns?.filter(element => 
                !['seleccionado_ant','cita','semana'].includes(element)
            );
            tableDef.hiddenColumns?.push('cant_h','cant_p','seleccionado','orden_relevamiento','mapa','rotacion','enc_autogenerado_dm','enc_autogenerado_dm_capa','h4','x','y');
            tableDef.fields.splice(2, 0, 
                {name :'idblaise'                , typeName: 'text'   , editable: false, inTable: false },
            );
            tableDef.fields.splice(26, 0, 
                {name :'lote'                , typeName: 'integer'   , editable: false, inTable: false },
            );
            const procesamientoFields = getProcesamientoFields({editable:false, inTable:false});
            tableDef.fields.splice(27,0,
                {name :'sensibilizado'               , typeName:'boolean' , editable: false },
                {name :'contacto_ant'                , typeName:'integer' , editable: false, inTable: false, title:'contacto_ant', description:'0: ninguno, 1: solo mail, 2: solo teléfono, 3: mail y teléfono' },
                ...procesamientoFields
            );
            const sqlMatch = match_id().sql!.from;
            // mail: arroba precedida y seguida de letra o número. Teléfono: telms o movil con al menos 8 dígitos (se ignoran paréntesis, guiones, +, etc.)
            const sqlTieneMail = `coalesce(auxt.seleccionado_ant->>'email' ~ '[[:alnum:]]@[[:alnum:]]', false)`;
            const sqlTieneTel = `coalesce(length(regexp_replace(coalesce(auxt.seleccionado_ant->>'telms',''), '\\D', '', 'g'))>=8
                or length(regexp_replace(coalesce(auxt.seleccionado_ant->>'movil',''), '\\D', '', 'g'))>=8, false)`;
            tableDef.sql!.from = `(select tb.idblaise, aux.*, auxt.sensibilizado, (case when ${sqlTieneMail} then 1 else 0 end + case when ${sqlTieneTel} then 2 else 0 end) as contacto_ant, ${procesamientoFields.map(f => `match.${f.name}`).join(', ')},match.lote from (${tableDef.sql!.from}) aux 
            left join ${sqlMatch} match on match.operativo=aux.operativo and match.enc=aux.enc
            left join tem_blaise tb on tb.operativo=aux.operativo and tb.enc=aux.enc
            join tem auxt on auxt.operativo=aux.operativo and auxt.enc=aux.enc )`;
        });

        be.appendToTableDefinition('tareas_tem',function(tableDef:TableDefinition){
            tableDef.hiddenColumns=tableDef.hiddenColumns?.filter(element => element !='semana');
            // console.log('camposhidden', tableDef.hiddenColumns )
            const procesamientoFields = getProcesamientoFields({editable:false, inTable:false});
           tableDef.fields.splice(2, 0, 
                {name :'idblaise'                , typeName: 'text'   , editable: false, inTable: false },
            );
            tableDef.fields.splice(28, 0, 
                {name :'lote'                , typeName: 'integer'   , editable: false, inTable: false },
            );
            tableDef.fields.splice(29, 0, 
                {name:'semana'               , typeName:'integer' , editable: false, inTable: false },
            );
            tableDef.fields.splice(30,0,
                ...procesamientoFields
            );
            const sqlMatch = match_id().sql!.from;
            tableDef.sql!.from = `(
                select tb.idblaise, aux.*, t.semana, ${procesamientoFields.map(f => `match.${f.name}`).join(', ')},match.lote 
                    from (${tableDef.sql!.from}) aux 
                        left join ${sqlMatch} match on match.operativo=aux.operativo and match.enc=aux.enc
                        join tem t on t.operativo=aux.operativo and t.enc=aux.enc
                        left join tem_blaise tb on tb.operativo=aux.operativo and tb.enc=aux.enc

            )`;
        })
        be.appendToTableDefinition('usuarios',function(tableDef:TableDefinition){
            tableDef.fields.push(
                {name:'usuario_blaise' , typeName:'text' , editable: true },
            );
        })
        be.appendToTableDefinition('tareas_tem_ingreso',function(tableDef:TableDefinition, _context?:TableContext){
            tableDef.sql!.from = tableDef.sql!.from!.replace(
                "'__implementar_en_operativo_final'",
                `(select nullif(concat_ws( '; ',case when seleccionado_ant->>'movil' is not null  then concat('cel:',seleccionado_ant->>'movil') else null end
                    , case when seleccionado_ant->>'telms' is not null  then concat('tel:',seleccionado_ant->>'telms') else null end
                    ),'')
                    from tem tel
                        where t.operativo = tel.operativo and t.enc=tel.enc
	                )`
            );
        })        

        be.appendToTableDefinition('areas_asignacion_general', function (tableDef:TableDefinition, _context?:TableContext) {
            let forExclude: string[] = [];
            for(let t of ['ingr']){
                for(let f of tableDef.tareasFields ?? []){
                    forExclude.push(`${f.prefijo}_${t}`);
                    forExclude.push(`${f.prefijo}_${t}_nombre`);
                    forExclude.push(`${f.prefijo}_${t}_apellido`);
                    forExclude.push(`${f.prefijo}_${t}_dispositivo`);
                }
            }
            tableDef.fields = tableDef.fields.filter((fieldDef:dmencu.FieldDefinition)=>!forExclude.includes(fieldDef.name));
        });
        //be.appendToTableDefinition('inconsistencias',function(tableDef:TableDefinition, context:Context){
        //    tableDef.fields.splice(2,0,
        //        {name:'persona'     , typeName:'bigint'   , editable: false},
        //    );
        //    tableDef.editable=tableDef.editable || context.puede?.encuestas.justificar;
        //    tableDef.fields.forEach(function(field){
        //        if(field.name=='pk_integrada'){
        //            field.visible=false;
        //        }
        //        if(field.name=='justificacion'){
        //            field.editable=context.forDump || context.puede?.encuestas.justificar;
        //        }
        //    })
        //    tableDef.fields=tableDef.fields.filter(f=>f.name !='hogar');
        //})
    }
  }
}
