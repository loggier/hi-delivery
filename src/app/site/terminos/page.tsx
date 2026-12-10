import type { Metadata } from 'next';
import Link from 'next/link';
import { LEGAL_CONFIG as L } from '@/lib/legal-config';

// TODO(legal): BORRADOR. Debe ser revisado por un abogado mexicano antes de publicarse como definitivo.

export const metadata: Metadata = {
  title: 'Términos y Condiciones | Hi! Delivery',
  description:
    'Términos y Condiciones de uso de Hi! Delivery para negocios afiliados y repartidores en México.',
};

export default function TerminosPage() {
  return (
    <article className="site-container site-legal">
      <div className="site-legal-inner">
        <h1>Términos y Condiciones</h1>
        <p className="site-legal-meta">
          Versión {L.termsVersion} · Última actualización: {L.termsLastUpdated}
        </p>

        <nav className="site-legal-toc" aria-labelledby="toc-title">
          <h2 id="toc-title">Índice</h2>
          <ol>
            <li><a href="#generales">Parte I. Disposiciones generales</a></li>
            <li><a href="#negocios">Parte II. Negocios afiliados</a></li>
            <li><a href="#repartidores">Parte III. Repartidores</a></li>
            <li><a href="#comunes">Parte IV. Cláusulas finales comunes</a></li>
          </ol>
        </nav>

        <section id="generales" aria-labelledby="generales-t">
          <h2 id="generales-t">Parte I. Disposiciones generales</h2>

          <h3 id="definiciones">1. Definiciones</h3>
          <ul>
            <li><strong>Hi! Delivery</strong> o <strong>la Plataforma</strong>: la plataforma digital operada por {L.legalName}, con domicilio en {L.address}.</li>
            <li><strong>Negocio</strong>: la persona física o moral que se afilia para ofrecer sus productos mediante la Plataforma.</li>
            <li><strong>Repartidor</strong>: la persona que, a través de la Plataforma, realiza la recolección y entrega de pedidos.</li>
            <li><strong>Cliente</strong>: la persona que solicita un pedido.</li>
            <li><strong>Usuario</strong>: cualquier Negocio o Repartidor que use la Plataforma.</li>
            <li><strong>Pedido</strong>: la solicitud de productos de un Negocio para su entrega a un Cliente.</li>
          </ul>

          <h3 id="objeto">2. Objeto</h3>
          <p>
            Estos Términos y Condiciones regulan el acceso y uso de la Plataforma, que conecta a Negocios, Repartidores y Clientes para la
            realización de entregas a domicilio en Culiacán, Sinaloa y las zonas donde Hi! Delivery opere. La Parte II aplica a los
            Negocios, la Parte III a los Repartidores y las Partes I y IV a todos los Usuarios.
          </p>

          <h3 id="aceptacion">3. Aceptación electrónica</h3>
          <p>
            Al marcar la casilla de aceptación, registrarte o usar la Plataforma, manifiestas que leíste y aceptas estos Términos y
            Condiciones. Esta aceptación por medios electrónicos tiene plena validez y se registra junto con la versión vigente del documento.
          </p>

          <h3 id="capacidad">4. Capacidad</h3>
          <p>
            Para registrarte debes ser mayor de edad y tener capacidad legal para obligarte. Si actúas en nombre de una persona moral o de
            un negocio, declaras que cuentas con las facultades necesarias para hacerlo.
          </p>

          <h3 id="cuentas">5. Cuentas y seguridad</h3>
          <ul>
            <li>Eres responsable de la confidencialidad de tus credenciales y de la actividad realizada con tu cuenta.</li>
            <li>La cuenta es personal e intransferible. No la compartas con terceros.</li>
            <li>Avísanos de inmediato si sospechas de un uso no autorizado.</li>
          </ul>

          <h3 id="uso-permitido">6. Uso permitido</h3>
          <p>Te comprometes a usar la Plataforma conforme a la ley y a estos Términos. Queda prohibido:</p>
          <ul>
            <li>Proporcionar información falsa o suplantar a otra persona.</li>
            <li>Realizar fraudes, manipular pedidos, pagos o la ubicación.</li>
            <li>Acosar, discriminar o agredir a otros Usuarios o Clientes.</li>
            <li>Intentar acceder sin autorización a los sistemas o interferir con su funcionamiento.</li>
            <li>Usar la Plataforma para actividades ilícitas o para productos cuya venta o transporte esté prohibido.</li>
          </ul>

          <h3 id="propiedad-hid">7. Propiedad intelectual de Hi! Delivery</h3>
          <p>
            La marca, el nombre, el logotipo, el software, el diseño y los contenidos de la Plataforma son propiedad de Hi! Delivery o de
            sus licenciantes. Estos Términos no te transfieren ningún derecho sobre ellos, salvo el uso limitado y revocable de la
            Plataforma para los fines aquí previstos.
          </p>

          <h3 id="datos">8. Protección de datos personales</h3>
          <p>
            Tratamos tus datos personales conforme a la Ley Federal de Protección de Datos Personales en Posesión de los Particulares
            (LFPDPPP) y al Aviso de Privacidad, que es un documento aparte.{' '}
            {/* TODO(legal): crear /site/privacidad y poner hasPrivacyPage en true. */}
            {L.hasPrivacyPage ? (
              <>Puedes consultarlo en <Link href="/site/privacidad">el Aviso de Privacidad</Link>.</>
            ) : (
              <>El Aviso de Privacidad está disponible a solicitud en {L.privacyEmail}.</>
            )}{' '}
            Puedes ejercer tus derechos de acceso, rectificación, cancelación y oposición escribiendo a ese mismo correo.
          </p>
        </section>

        <section id="negocios" aria-labelledby="negocios-t">
          <h2 id="negocios-t">Parte II. Negocios afiliados</h2>

          <h3 id="n-alta">9. Alta y verificación</h3>
          <p>
            Para afiliarte debes completar el registro y, cuando te lo pidamos, entregar la documentación de verificación: identificación
            oficial (INE) del propietario, constancia de situación fiscal, RFC y ubicación del establecimiento. Hi! Delivery puede aprobar,
            rechazar o condicionar la afiliación tras revisar esa información.
          </p>

          <h3 id="n-veracidad">10. Veracidad y facultades</h3>
          <p>
            Declaras que los datos y documentos que proporcionas son verdaderos y vigentes, y que quien realiza el registro tiene
            facultades para obligar al Negocio. Debes mantener tu información actualizada.
          </p>

          <h3 id="n-comisiones">11. Comisiones y cargos</h3>
          <p>
            Por el uso de la Plataforma, el Negocio pagará las comisiones y cargos vigentes según la tarifa que Hi! Delivery le comunique.
            Cualquier cambio en la tarifa se te notificará con anticipación conforme a la cláusula de modificaciones.
          </p>

          <h3 id="n-liquidaciones">12. Liquidaciones</h3>
          <p>
            Hi! Delivery liquidará al Negocio los importes de los pedidos cobrados a través de la Plataforma, descontando las comisiones,
            cargos, ajustes y retenciones aplicables, con la periodicidad y forma que se te comunique. Podrás solicitar aclaraciones
            sobre cualquier liquidación en el correo de contacto.
          </p>

          <h3 id="n-producto">13. Responsabilidad sobre el producto</h3>
          <p>El Negocio es el único responsable de los productos que ofrece, incluyendo:</p>
          <ul>
            <li>Calidad, higiene, preparación y empaque adecuados.</li>
            <li>La exactitud de precios, descripciones, fotografías e información de alérgenos.</li>
            <li>Contar con los permisos sanitarios y de funcionamiento que exijan las autoridades.</li>
            <li>Atender las reclamaciones de Clientes relacionadas con el producto, sin perjuicio de los derechos del consumidor previstos en la Ley Federal de Protección al Consumidor (LFPC).</li>
          </ul>

          <h3 id="n-cancelaciones">14. Cancelaciones y reembolsos</h3>
          <p>
            Cuando un pedido se cancele o se reembolse por causas imputables al Negocio (por ejemplo, producto agotado, error en el pedido
            o producto en mal estado), el importe correspondiente podrá descontarse de sus liquidaciones. Si la causa es imputable a
            Hi! Delivery o al Repartidor, se atenderá conforme a las políticas vigentes de la Plataforma.
          </p>

          <h3 id="n-entrega">15. Entrega del pedido al Repartidor</h3>
          <p>
            El Negocio debe tener el pedido listo, correctamente empacado y sellado en el tiempo estimado, y entregarlo al Repartidor
            asignado verificando que corresponda al pedido. Las demoras reiteradas pueden afectar la operación y generar medidas
            conforme a estos Términos.
          </p>

          <h3 id="n-facturacion">16. Facturación, impuestos y retenciones</h3>
          <p>
            Hi! Delivery emitirá la factura de sus comisiones y cargos. El Negocio es responsable de sus propias obligaciones fiscales.
            La Plataforma realizará las retenciones y aplicará las tasas vigentes conforme a las disposiciones fiscales aplicables.
          </p>

          <h3 id="n-pi">17. Propiedad intelectual del Negocio</h3>
          <p>
            El Negocio conserva la titularidad de su marca, logotipo, fotografías y contenidos. Nos otorga una licencia limitada, no
            exclusiva y revocable para mostrarlos en la Plataforma y en materiales promocionales de Hi! Delivery relacionados con su
            afiliación, mientras esté afiliado. Declara contar con los derechos necesarios sobre dichos contenidos.
          </p>

          <h3 id="n-suspension">18. Suspensión y baja</h3>
          <p>
            Hi! Delivery podrá suspender o dar de baja al Negocio por incumplimiento de estos Términos, información falsa, quejas graves
            o reiteradas, o riesgos para la seguridad de Clientes o Repartidores. Salvo casos graves o urgentes, se le avisará y se le
            dará oportunidad de aclarar. El Negocio también puede darse de baja en cualquier momento, cumpliendo sus obligaciones
            pendientes.
          </p>
        </section>

        <section id="repartidores" aria-labelledby="repartidores-t">
          <h2 id="repartidores-t">Parte III. Repartidores</h2>

          <h3 id="r-regimen">19. Régimen aplicable</h3>
          <p>
            La relación con los Repartidores se rige por la ley mexicana vigente, incluido el Capítulo IX Bis (trabajo en plataformas
            digitales) de la Ley Federal del Trabajo. Conforme a ese régimen, se reconoce a la persona repartidora como trabajadora de
            plataforma digital cuando su ingreso neto mensual obtenido por la Plataforma alcance al menos un salario mínimo mensual
            general, con los derechos y la seguridad social que la ley establece (incluyendo IMSS y la cobertura de riesgos de trabajo
            durante el tiempo efectivo de trabajo). Si no alcanza ese ingreso, se le trata como persona prestadora de servicios
            independiente. Nada de lo aquí dispuesto limita los derechos que la ley te reconozca.
          </p>

          <h3 id="r-libertad">20. Libertad de conexión y de aceptación</h3>
          <p>
            Decides cuándo conectarte y desconectarte de la Plataforma y si aceptas o rechazas cada pedido que se te ofrezca, sin que ello,
            por sí solo, genere una sanción.
          </p>

          <h3 id="r-pago">21. Pago y propinas</h3>
          <p>
            Recibirás un pago por cada servicio o tarea realizada, según la tarifa que se te comunique, menos las retenciones fiscales y
            de seguridad social que correspondan conforme a las disposiciones aplicables. Las propinas se entregan al Repartidor.
          </p>

          <h3 id="r-requisitos">22. Requisitos de registro</h3>
          <ul>
            <li>Ser mayor de edad.</li>
            <li>Presentar identificación oficial (INE).</li>
            <li>Presentar licencia de conducir o documentos del vehículo (como tarjeta de circulación), según el medio de transporte que uses.</li>
            <li>Contar con RFC y constancia de situación fiscal.</li>
          </ul>

          <h3 id="r-veracidad">23. Veracidad de datos</h3>
          <p>
            Debes proporcionar datos y documentos verdaderos y vigentes, y actualizarlos cuando cambien. Proporcionar información falsa
            es causa de suspensión o baja.
          </p>

          <h3 id="r-ubicacion">24. Ubicación en tiempo real</h3>
          <p>
            Para asignar y dar seguimiento a las entregas, la aplicación usa tu ubicación en tiempo real únicamente mientras estés
            conectado. Cuando te desconectas, deja de utilizarse para esa finalidad. El tratamiento de tus datos se detalla en el Aviso de
            Privacidad.
          </p>

          <h3 id="r-efectivo">25. Manejo de efectivo</h3>
          <p>
            En los pedidos con cobro contra entrega, el Repartidor cobra al Cliente el importe indicado en la aplicación y lo liquida a
            Hi! Delivery en la forma y plazo que se le indiquen. Si hay faltantes, se te notificará el monto y el pedido relacionado, y
            podrás aclararlo antes de que se aplique cualquier descuento o medida. La Plataforma revisará la aclaración y te responderá.
          </p>

          <h3 id="r-conducta">26. Conducta y seguridad vial</h3>
          <ul>
            <li>Trata con respeto a Clientes, Negocios y personal de Hi! Delivery.</li>
            <li>Respeta las leyes de tránsito y circula con precaución; tu seguridad es la prioridad sobre el tiempo de entrega.</li>
            <li>Mantén el pedido en buen estado, no lo abras ni lo consumas y entrégalo solo al Cliente.</li>
            <li>No uses la aplicación mientras conduces de forma que ponga en riesgo tu seguridad.</li>
          </ul>

          <h3 id="r-suspension">27. Suspensión y baja</h3>
          <p>
            Hi! Delivery puede suspender o dar de baja tu cuenta por incumplimiento de estos Términos o de la ley. Se te informará el
            motivo y podrás solicitar una aclaración o revisión en el correo de contacto, salvo situaciones graves o urgentes en las que la
            suspensión sea inmediata mientras se revisa el caso.
          </p>

          <h3 id="r-inactividad">28. Inactividad</h3>
          <p>
            Si permaneces inactivo durante 30 días naturales, la relación se dará por terminada sin responsabilidad para ninguna de las
            partes. Si después vuelves a cumplir las condiciones para prestar servicios, se considerará una relación nueva.
          </p>

          <h3 id="r-privacidad">29. Privacidad</h3>
          <p>
            El tratamiento de tus datos personales, incluidos los de ubicación, se rige por el Aviso de Privacidad (ver cláusula 8).
          </p>
        </section>

        <section id="comunes" aria-labelledby="comunes-t">
          <h2 id="comunes-t">Parte IV. Cláusulas finales comunes</h2>

          <h3 id="c-responsabilidad">30. Limitación de responsabilidad</h3>
          <p>
            Hi! Delivery actúa como intermediaria tecnológica y no es responsable de la calidad, seguridad o legalidad de los productos
            de los Negocios. En la medida permitida por la ley, no responde por daños indirectos ni por interrupciones del servicio ajenas
            a su control. Esta limitación no excluye la responsabilidad por dolo ni por obligaciones que la ley no permita limitar, y no
            implica renuncia a los derechos del consumidor ante la Procuraduría Federal del Consumidor (PROFECO).
          </p>

          <h3 id="c-modificaciones">31. Modificaciones</h3>
          <p>
            Podemos modificar estos Términos. Te avisaremos con anticipación razonable por la aplicación, el correo registrado o el sitio
            web. Si no estás de acuerdo con los cambios, puedes dejar de usar la Plataforma y darte de baja; el uso posterior a la
            fecha de entrada en vigor implica aceptación de la nueva versión.
          </p>

          <h3 id="c-terminacion">32. Suspensión y terminación</h3>
          <p>
            Cualquiera de las partes puede terminar la relación conforme a lo previsto en estos Términos. La terminación no afecta las
            obligaciones ya generadas, como pagos, liquidaciones o responsabilidades pendientes.
          </p>

          <h3 id="c-ley">33. Ley aplicable y jurisdicción</h3>
          <p>
            Estos Términos se rigen por las leyes de los Estados Unidos Mexicanos. Para su interpretación y cumplimiento, las partes se
            someten a los tribunales competentes de {L.jurisdictionCity}, sin perjuicio de los derechos que correspondan a los consumidores
            ante PROFECO y de las vías que la ley laboral otorgue a los trabajadores.
          </p>

          <h3 id="c-contacto">34. Contacto</h3>
          <p>
            Para dudas, aclaraciones o notificaciones, escríbenos a {L.contactEmail}. Para temas de privacidad: {L.privacyEmail}.
            Domicilio: {L.address}.
          </p>

          <p className="site-legal-meta">
            Versión {L.termsVersion}. Última actualización: {L.termsLastUpdated}.
          </p>
        </section>
      </div>
    </article>
  );
}
